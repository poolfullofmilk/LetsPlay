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
using NLog;
using Drawing = System.Drawing;

namespace LetsPlay.Desktop;

public partial class MainWindow : Window
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    // Tests On A PC In Use Never Take Its Focus
    private static readonly bool s_quiet = AppInfo.TestSwitch("LETSPLAY_QUIET") is not null;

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

        // Keys And Pointer Lock Work Without A Click First
        Activated += (_, _) => (Content as BlazorWebView)?.WebView?.Focus();
        SourceInitialized += (_, _) =>
        {
            WindowCaptionTheme.Apply(this);

            // Opens Where And How It Was Left
            if (UserSettings.Load().Window is { } bounds)
            {
                WindowPlacement.Apply(this, bounds);
            }
        };
        Content = CreatePage();
    }

    public void ShowInFront()
    {
        Show();
        if (WindowState == WindowState.Minimized)
        {
            // Back To How It Was, Maximised Included
            SystemCommands.RestoreWindow(this);
        }

        if (!s_quiet)
        {
            Activate();
        }
    }

    private BlazorWebView CreatePage()
    {
        var page = new BlazorWebView
        {
            HostPage = @"wwwroot\index.html",
            Services = _services,

            // The Plain Control, The Composition One Copies Every Frame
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
            initializing.EnvironmentOptions = new CoreWebView2EnvironmentOptions(
                BrowserArguments()
            );
        };
        page.BlazorWebViewInitialized += (_, initialized) =>
            SetUpBrowser(page, initialized.WebView.CoreWebView2);

        // No Link Leaves The App, Every Outside Page Is Refused
        page.UrlLoading += (_, loading) =>
        {
            if (loading.UrlLoadingStrategy != UrlLoadingStrategy.OpenInWebView)
            {
                s_logger.Warn("Refused A Page Outside The App");
                loading.UrlLoadingStrategy = UrlLoadingStrategy.CancelLoad;
            }
        };
        return page;
    }

    private static string BrowserArguments()
    {
        // Real Addresses Let Friends On One Network Connect Directly
        var features = "WebRtcHideLocalIpsWithMdns";

        // A Minimised Host Keeps Running The Game At Full Speed
        features += ",IntensiveWakeUpThrottling,CalculateNativeWinOcclusion";
        var arguments =
            $"--disable-features={features} --disable-background-timer-throttling"
            + " --disable-renderer-backgrounding --disable-backgrounding-occluded-windows";

        // Game Sounds Play Without A Click First
        arguments += " --autoplay-policy=no-user-gesture-required";

        // Sandboxed Tests Drive The Page Over The DevTools Protocol
        if (AppInfo.TestSwitch("LETSPLAY_DEBUG_PORT") is { } port)
        {
            arguments += $" --remote-debugging-port={port}";
        }

        return arguments;
    }

    private void SetUpBrowser(BlazorWebView page, CoreWebView2 browser)
    {
        // Page Background Before The First Paint, No White Flash
        page.WebView.DefaultBackgroundColor = Drawing.Color.FromArgb(0x20, 0x20, 0x20);

        // A Crashed Page Reloads, Its Party Ends For Friends
        browser.ProcessFailed += (_, failed) =>
        {
            s_logger.Warn($"Failed In The Browser, {failed.ProcessFailedKind}");
            if (failed.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
            {
                _ = ReplacePageAsync(page);
            }
            else if (
                failed.ProcessFailedKind
                is CoreWebView2ProcessFailedKind.RenderProcessExited
                    or CoreWebView2ProcessFailedKind.RenderProcessUnresponsive
            )
            {
                browser.Reload();
            }
        };

        // Test Copies Make No Sound
        browser.IsMuted = s_quiet;

        // No Browser Keys, Zoom, Menus Or Popups
        browser.Settings.AreBrowserAcceleratorKeysEnabled = false;
        browser.Settings.IsZoomControlEnabled = false;
        browser.Settings.IsPinchZoomEnabled = false;
        browser.Settings.AreDefaultContextMenusEnabled = false;
        browser.Settings.IsStatusBarEnabled = false;
        browser.Settings.IsGeneralAutofillEnabled = false;
        browser.Settings.IsPasswordAutosaveEnabled = false;
        browser.Settings.AreHostObjectsAllowed = false;

        // No DevTools, Except For Tests Driving A Sandbox
        browser.Settings.AreDevToolsEnabled = AppInfo.TestSwitch("LETSPLAY_DEBUG_PORT") is not null;
        browser.NewWindowRequested += (_, requested) => requested.Handled = true;

        // No Downloads And Nothing Dropped In From Outside
        browser.DownloadStarting += (_, starting) =>
        {
            starting.Cancel = true;
            s_logger.Warn("Refused A Download");
        };
        page.WebView.AllowExternalDrop = false;

        // No Camera, Microphone, Location Or Anything Else, Ever
        browser.PermissionRequested += (_, requested) =>
        {
            s_logger.Info($"Refused The Page {requested.PermissionKind}");
            requested.State = CoreWebView2PermissionState.Deny;
        };
        browser.ScreenCaptureStarting += (_, starting) =>
        {
            starting.Cancel = true;
            s_logger.Warn("Refused A Screen Capture");
        };
        browser.ContainsFullScreenElementChanged += (_, _) =>
            ShowFullScreen(browser.ContainsFullScreenElement);
    }

    private async Task ReplacePageAsync(BlazorWebView dead)
    {
        // The Whole Browser Gone, A New One Takes Its Place
        await dead.DisposeAsync();
        Content = CreatePage();
    }

    private void ShowFullScreen(bool isFullScreen)
    {
        // The Board Takes The Whole Monitor
        if (isFullScreen)
        {
            _windowedState = WindowState;
            _windowedSize = new Size(Width, Height);
            WindowStyle = WindowStyle.None;
            WindowState = WindowState.Normal;
            WindowState = WindowState.Maximized;
            return;
        }

        // The Size It Had, Full Screen Left It Screen Sized
        WindowStyle = WindowStyle.SingleBorderWindow;
        WindowState = _windowedState;
        (Width, Height) = (_windowedSize.Width, _windowedSize.Height);
    }

    // An Update, A Newer Install Or The Uninstall Asked: Goodbye Without A Question
    public void EndNow()
    {
        _asking = true;
        Close();
    }

    protected override void OnClosing(CancelEventArgs eventArgs)
    {
        // Asked Like End Party, Then Goodbye First, So Friends Know At Once
        if (!_ending && _party.State != PartyState.Off)
        {
            eventArgs.Cancel = true;

            // Once This Close Is Called Off: A Closing Window Cannot Show Itself
            _ = Dispatcher.InvokeAsync(AskThenCloseAsync);
            return;
        }

        if (WindowStyle != WindowStyle.None && WindowPlacement.Read(this) is { } bounds)
        {
            (UserSettings.Load() with { Window = bounds }).Save();
        }

        base.OnClosing(eventArgs);
    }

    private async Task AskThenCloseAsync()
    {
        // A Second Close While Asking Ends Anyway, So A Stuck Page Never Keeps The Window
        if (!_asking && MainLayout.AskToLeave is { } ask)
        {
            _asking = true;
            ShowInFront();

            // The Dialog Shows Outside The Board: Full Screen Would Hide It And A Captured Mouse Could Not Click It
            if ((Content as BlazorWebView)?.WebView?.CoreWebView2 is { } browser)
            {
                await browser.ExecuteScriptAsync(
                    "document.exitPointerLock();document.fullscreenElement&&document.exitFullscreen()"
                );
            }

            var leave = await ask();
            _asking = false;
            if (!leave)
            {
                return;
            }
        }

        _ending = true;
        try
        {
            await _party.LeaveAsync().WaitAsync(TimeSpan.FromSeconds(2));
        }
        catch (Exception exception)
        {
            // A Hung Or Failed Goodbye Never Keeps The Window
            s_logger.Warn($"Failed To Say Goodbye, {exception.GetType().Name}");
        }

        Close();
    }
}
