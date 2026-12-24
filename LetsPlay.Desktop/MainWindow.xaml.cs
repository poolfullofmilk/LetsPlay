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
using Microsoft.Web.WebView2.Wpf;
using NLog;

namespace LetsPlay.Desktop;

public partial class MainWindow : Window
{
    private const string LeaveBoard =
        "document.exitPointerLock();document.fullscreenElement&&document.exitFullscreen()";

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_goodbyeLimit = TimeSpan.FromSeconds(2);
    private static readonly string? s_debugPort = AppInfo.TestSwitch("LETSPLAY_DEBUG_PORT");
    private static readonly bool s_quiet = AppInfo.TestSwitch("LETSPLAY_QUIET") is not null;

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
    private readonly WindowFullScreen _fullScreen;
    private bool _ending;
    private bool _asking;

    public MainWindow(IServiceProvider services, Party party)
    {
        InitializeComponent();
        (_services, _party) = (services, party);
        _fullScreen = new WindowFullScreen(this);
        ShowActivated = !s_quiet;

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
            eventArgs.Cancel = true;
            _ = Dispatcher.InvokeAsync(AskThenCloseAsync);
            return;
        }

        if (WindowPlacement.Read(this) is { } bounds)
        {
            UserSettings.Update(settings => settings with { Window = bounds });
        }

        base.OnClosing(eventArgs);
    }

    private BlazorWebView CreatePage()
    {
        var page = new BlazorWebView
        {
            HostPage = @"wwwroot\index.html",
            Services = _services,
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
            ((PageWebView)page.WebView).BrowserLost += () => _ = ReplacePageAsync(page);
        };
        page.BlazorWebViewInitialized += (_, initialized) =>
        {
            var browser = initialized.WebView.CoreWebView2;
            browser.IsMuted = s_quiet;
            browser.Settings.AreDevToolsEnabled = s_debugPort is not null;
            browser.ContainsFullScreenElementChanged += (_, _) =>
                _fullScreen.Follow(browser.ContainsFullScreenElement);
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

    private async Task ReplacePageAsync(BlazorWebView dead)
    {
        if (Content != dead)
        {
            return;
        }

        _fullScreen.Follow(false);
        await PageRelease.LetGoAsync(dead, dead.WebView, browserGone: true);
        Content = CreatePage();
    }

    private async Task AskThenCloseAsync()
    {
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
            s_logger.Warn($"Failed To Say Goodbye: Error={exception.GetType().Name}");
        }

        Close();
    }
}
