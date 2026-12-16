using System.ComponentModel;
using System.Windows;
using System.Windows.Controls;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Desktop.Components;
using LetsPlay.Desktop.Components.Layout;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using LetsShared.Desktop.Interop;
using Microsoft.AspNetCore.Components.WebView;
using Microsoft.AspNetCore.Components.WebView.Wpf;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using NLog;
using Drawing = System.Drawing;

namespace LetsPlay.Desktop;

public partial class MainWindow : Window
{
    private const string LeaveBoard =
        "document.exitPointerLock();document.fullscreenElement&&document.exitFullscreen()";

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_goodbyeLimit = TimeSpan.FromSeconds(2);
    private static readonly Drawing.Color s_background = Drawing.Color.FromArgb(0x20, 0x20, 0x20);
    private static readonly string? s_debugPort = AppInfo.TestSwitch("LETSPLAY_DEBUG_PORT");
    private static readonly bool s_quiet = AppInfo.TestSwitch("LETSPLAY_QUIET") is not null;

    // Two versions open at once share the browser profile, which only works while these stay the same
    // WebRtcHideLocalIpsWithMdns off: friends on one network then connect directly
    private static readonly string s_browserArguments = string.Join(
            ' ',
            "--disable-features=WebRtcHideLocalIpsWithMdns,IntensiveWakeUpThrottling,CalculateNativeWinOcclusion",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--disable-backgrounding-occluded-windows",
            "--autoplay-policy=no-user-gesture-required",
            s_debugPort is null ? "" : $"--remote-debugging-port={s_debugPort}"
        )
        .TrimEnd();

    private readonly IServiceProvider _services;
    private readonly Party _party;
    private WindowState _windowedState;
    private Size _windowedSize;
    private bool _ending;
    private bool _asking;

    public MainWindow(IServiceProvider services, Party party)
    {
        InitializeComponent();
        (_services, _party) = (services, party);
        ShowActivated = !s_quiet;

        // Pointer lock is refused to a page without native focus
        Activated += (_, _) => WebView?.Focus();
        SourceInitialized += (_, _) =>
        {
            WindowCaptionTheme.Apply(this);
            if (UserSettings.Load().Window is { } bounds)
            {
                WindowPlacement.Apply(this, bounds);
            }
        };
        Content = CreatePage();
    }

    private IWebView2? WebView => (Content as BlazorWebView)?.WebView;

    public void ShowInFront()
    {
        Show();
        if (WindowState == WindowState.Minimized)
        {
            SystemCommands.RestoreWindow(this);
        }

        if (!s_quiet)
        {
            Activate();
        }
    }

    public void EndNow()
    {
        _asking = true;
        Close();
    }

    protected override void OnClosing(CancelEventArgs eventArgs)
    {
        if (!_ending && _party.State != PartyState.Off)
        {
            // Asked only once this close is called off: a closing window cannot show itself
            eventArgs.Cancel = true;
            _ = Dispatcher.InvokeAsync(AskThenCloseAsync);
            return;
        }

        if (WindowStyle != WindowStyle.None && WindowPlacement.Read(this) is { } bounds)
        {
            UserSettings.Update(settings => settings with { Window = bounds });
        }

        base.OnClosing(eventArgs);
    }

    private static void SetUpBrowser(IWebView2 view, CoreWebView2 browser)
    {
        view.DefaultBackgroundColor = s_background;
        view.AllowExternalDrop = false;
        browser.IsMuted = s_quiet;
        browser.Settings.AreBrowserAcceleratorKeysEnabled = false;
        browser.Settings.IsZoomControlEnabled = false;
        browser.Settings.IsPinchZoomEnabled = false;
        browser.Settings.AreDefaultContextMenusEnabled = false;
        browser.Settings.IsStatusBarEnabled = false;
        browser.Settings.IsGeneralAutofillEnabled = false;
        browser.Settings.IsPasswordAutosaveEnabled = false;
        browser.Settings.AreHostObjectsAllowed = false;
        browser.Settings.AreDevToolsEnabled = s_debugPort is not null;
        browser.NewWindowRequested += (_, requested) => requested.Handled = true;
        browser.DownloadStarting += (_, starting) =>
        {
            starting.Cancel = true;
            s_logger.Warn("Refused A Download");
        };
        browser.PermissionRequested += (_, requested) =>
        {
            requested.State = CoreWebView2PermissionState.Deny;
            s_logger.Info($"Refused The Page {requested.PermissionKind}");
        };
        browser.ScreenCaptureStarting += (_, starting) =>
        {
            starting.Cancel = true;
            s_logger.Warn("Refused A Screen Capture");
        };
    }

    private BlazorWebView CreatePage()
    {
        var page = new BlazorWebView
        {
            HostPage = @"wwwroot\index.html",
            Services = _services,
            // The plain control, since the default composition one copies every frame
            Template = new ControlTemplate
            {
                VisualTree = new FrameworkElementFactory(typeof(PageWebView), "WebView"),
            },
        };
        page.RootComponents.Add(
            new RootComponent { Selector = "#app", ComponentType = typeof(Routes) }
        );
        page.BlazorWebViewInitializing += (_, initializing) =>
        {
            initializing.UserDataFolder = Path.Combine(AppInfo.LocalDirectory, "WebView2");
            initializing.EnvironmentOptions = new(s_browserArguments);
        };
        page.BlazorWebViewInitialized += (_, initialized) =>
        {
            var browser = initialized.WebView.CoreWebView2;
            SetUpBrowser(page.WebView, browser);
            browser.ProcessFailed += (_, failed) => Recover(page, browser, failed);
            browser.ContainsFullScreenElementChanged += (_, _) =>
                ShowFullScreen(browser.ContainsFullScreenElement);
        };
        page.UrlLoading += (_, loading) =>
        {
            if (loading.UrlLoadingStrategy != UrlLoadingStrategy.OpenInWebView)
            {
                loading.UrlLoadingStrategy = UrlLoadingStrategy.CancelLoad;
                s_logger.Warn("Refused A Page Outside The App");
            }
        };
        return page;
    }

    private void Recover(
        BlazorWebView page,
        CoreWebView2 browser,
        CoreWebView2ProcessFailedEventArgs failed
    )
    {
        s_logger.Warn($"Failed In The Browser, {failed.ProcessFailedKind}");
        switch (failed.ProcessFailedKind)
        {
            case CoreWebView2ProcessFailedKind.BrowserProcessExited:
                _ = ReplacePageAsync(page);
                break;
            case CoreWebView2ProcessFailedKind.RenderProcessExited:
            case CoreWebView2ProcessFailedKind.RenderProcessUnresponsive:
                browser.Reload();
                break;
        }
    }

    private async Task ReplacePageAsync(BlazorWebView dead)
    {
        await dead.DisposeAsync();
        Content = CreatePage();
    }

    private void ShowFullScreen(bool isFullScreen)
    {
        if (isFullScreen)
        {
            _windowedState = WindowState;
            _windowedSize = new Size(Width, Height);
            WindowStyle = WindowStyle.None;

            // Through Normal, or a maximised window keeps the taskbar in view
            WindowState = WindowState.Normal;
            WindowState = WindowState.Maximized;
            return;
        }

        WindowStyle = WindowStyle.SingleBorderWindow;
        WindowState = _windowedState;
        (Width, Height) = (_windowedSize.Width, _windowedSize.Height);
    }

    private async Task AskThenCloseAsync()
    {
        // A second close while it asks ends anyway, so a stuck page never keeps the window
        if (!_asking && MainLayout.AskToLeave is { } askAsync)
        {
            _asking = true;
            ShowInFront();
            if (WebView?.CoreWebView2 is { } browser)
            {
                await browser.ExecuteScriptAsync(LeaveBoard);
            }

            var leaves = await askAsync();
            _asking = false;
            if (!leaves)
            {
                return;
            }
        }

        _ending = true;
        try
        {
            await _party.LeaveAsync().WaitAsync(s_goodbyeLimit);
        }
        catch (Exception exception)
        {
            s_logger.Warn($"Failed To Say Goodbye, {exception.GetType().Name}");
        }

        Close();
    }
}
