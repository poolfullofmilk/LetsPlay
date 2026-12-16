using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security;
using System.Windows;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Session;
using LetsShared.Desktop.Updates;
using LetsShared.Look;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;
using MudBlazor.Services;
using NLog;

namespace LetsPlay.Desktop;

public partial class App : Application
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    private EventWaitHandle? _showSignal;
    private EventWaitHandle? _exitSignal;

    [ModuleInitializer]
    internal static void SetUpLogging()
    {
        // Set Before Any Logger, So No NLog File Loads
        LogManager
            .Setup()
            .LoadConfiguration(configuration =>
            {
                // The Page Names Players, Kept Out Of Reports
                configuration
                    .ForLogger(Party.PageLogger)
                    .WriteToFile(
                        Path.Combine(AppInfo.LogsDirectory, "Party", "party-${shortdate}.txt"),
                        maxArchiveFiles: 30
                    )
                    .WithAsync(NLog.Targets.Wrappers.AsyncTargetWrapperOverflowAction.Grow);

                // Stops Them Reaching The Day's Log
                configuration.ForLogger(Party.PageLogger).WriteToNil();

                configuration
                    .ForLogger()
                    .FilterMinLevel(NLog.LogLevel.Debug)
                    // A Month Of Daily Logs, Older Ones Go
                    .WriteToFile(
                        Path.Combine(AppInfo.LogsDirectory, "log-${shortdate}.txt"),
                        maxArchiveFiles: 30
                    )
                    // Written On Its Own Thread, Callers Never Wait On Disk
                    .WithAsync(NLog.Targets.Wrappers.AsyncTargetWrapperOverflowAction.Grow);
            });
    }

    protected override void OnStartup(StartupEventArgs eventArgs)
    {
        // Before Any Other Updater Call Or Update Screen
        Updater.Use(
            new ReleasedApp
            {
                Name = AppInfo.DisplayName,
                Author = AppInfo.Author,
                Repository = "poolfullofmilk/LetsPlay",
                SigningKey =
                    "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEXXoatCwgNyKB0RB8SG/Zl+fBafsEYAK9b2H0h8lhNtN2bhflF+Axo71awLiDw68gIfn5UxXr1pyJ5e9TVzwsOg==",
                Version = AppInfo.Version,
                Commit = AppInfo.Commit,
                ExitSignalName = AppInfo.SignalName(Updater.ExitSignal, everyVersion: true),
                IsSandboxed = AppInfo.SandboxRoot is not null,
            }
        );
        base.OnStartup(eventArgs);

        // Started From The Setup Window, Its Twin Shows Meanwhile
        Updater.ShowSetup(eventArgs.Args);

        // Release Builds Take No Browser Settings From Outside
#if !DEBUG
        foreach (var name in Environment.GetEnvironmentVariables().Keys.OfType<string>())
        {
            if (name.StartsWith("WEBVIEW2_", StringComparison.OrdinalIgnoreCase))
            {
                Environment.SetEnvironmentVariable(name, null);
            }
        }
#endif

        if (eventArgs.Args.Contains(Updater.UninstallArgument) && Updater.CanInstall)
        {
            Uninstall();
            return;
        }

        // The Version Being Replaced Exits Before Its Exe Is Touched; A Download Installs Itself And Starts From There
        var previousVersion = Updater.WaitForPreviousVersion(eventArgs.Args);
        if (Updater.MoveToInstallFolder(eventArgs.Args))
        {
            Shutdown();
            return;
        }

        // A Crash Off The Window's Thread Ends LetsPlay, Logged First
        AppDomain.CurrentDomain.UnhandledException += (_, exceptionArgs) =>
        {
            s_logger.Fatal(exceptionArgs.ExceptionObject as Exception, "Crashed");
            LogManager.Shutdown();
        };

        // A Second Launch Shows The First Window Instead
        bool isFirstInstance;
        try
        {
            _showSignal = new EventWaitHandle(
                false,
                EventResetMode.AutoReset,
                AppInfo.SignalName(Updater.ShowSignal),
                out isFirstInstance
            );
        }
        catch (UnauthorizedAccessException)
        {
            // Held By A Copy We Cannot Reach
            s_logger.Warn("Found Another Copy Running");
            Updater.EndSetup();
            Shutdown();
            return;
        }

        if (!isFirstInstance)
        {
            // This Launch Holds The Right To The Foreground And Hands It On, Or The First Window Only Flashes In The Taskbar
            _ = AllowSetForegroundWindow(AnyProcess);
            _showSignal.Set();
            Updater.EndSetup();
            Shutdown();
            return;
        }

        // Part Of Windows 11, Only A Stripped Windows Lacks It
        var webView = WebViewVersion();
        if (webView is null)
        {
            Updater.EndSetup();
            MessageBox.Show(
                "LetsPlay needs the Microsoft Edge WebView2 runtime, part of Windows 11",
                AppInfo.DisplayName,
                MessageBoxButton.OK,
                MessageBoxImage.Error
            );
            Shutdown(1);
            return;
        }

        // A Failure In The Page Is Logged, Never Fatal
        DispatcherUnhandledException += (_, exceptionArgs) =>
        {
            exceptionArgs.Handled = true;
            s_logger.Error(exceptionArgs.Exception, "Failed In The Page");
        };
        TaskScheduler.UnobservedTaskException += (_, exceptionArgs) =>
        {
            s_logger.Error(exceptionArgs.Exception, "Failed In A Background Task");
            exceptionArgs.SetObserved();
        };

        _ = Task.Run(() => SecureChannel.SelfTest());

        s_logger.Info(
            $"Started {AppInfo.DisplayName} {AppInfo.VersionText} On {AppInfo.WindowsText}, .NET {Environment.Version}{(AppInfo.SandboxRoot is null ? "" : ", Sandboxed")}"
        );

        // What This PC Brings, So A Report Reads Against It
        s_logger.Info(
            $"Found {ProcessorText()}, {Math.Round(GC.GetGCMemoryInfo().TotalAvailableMemoryBytes / 1073741824.0)} GB Of Memory And WebView2 {webView}"
        );

        var services = new ServiceCollection();
        services.AddWpfBlazorWebView();
#if DEBUG
        services.AddBlazorWebViewDeveloperTools();
#endif
        services.AddMudServices(configuration =>
            AppTheme.SetSnackbars(configuration.SnackbarConfiguration)
        );

        var party = new Party();
        services.AddSingleton(party);
        MainWindow window;
        try
        {
            window = new MainWindow(services.BuildServiceProvider(), party);
        }
        catch (Exception exception)
            when (File.Exists(previousVersion) && previousVersion != Environment.ProcessPath)
        {
            // An Update Whose Window Cannot Be Built Hands Back To The Version It Replaced; A Failure Later, In The Page, Does Not
            s_logger.Fatal(exception, "Failed To Start");
            Updater.EndSetup();
            Updater.Launch(previousVersion);
            Shutdown(1);
            return;
        }

        MainWindow = window;
        ThreadPool.RegisterWaitForSingleObject(
            _showSignal,
            (_, _) => Dispatcher.InvokeAsync(window.ShowInFront),
            null,
            Timeout.Infinite,
            executeOnlyOnce: false
        );

        // A Newer Install Or The Uninstall Asks It To Exit
        _exitSignal = new EventWaitHandle(
            false,
            EventResetMode.AutoReset,
            Updater.App.ExitSignalName
        );
        ThreadPool.RegisterWaitForSingleObject(
            _exitSignal,
            (_, _) => Dispatcher.InvokeAsync(window.EndNow),
            null,
            Timeout.Infinite,
            executeOnlyOnce: true
        );

        // The Setup Window Stays Until This One Is Drawn
        window.ContentRendered += (_, _) => Updater.EndSetup();
        window.Show();

        // Started Well: Shortcuts And The Apps Entry Point Here, Unpacked Copies Go; Older Exes Wait For The Page (MainLayout)
        var download = Updater.DownloadOf(eventArgs.Args);
        _ = Task.Run(() =>
        {
            // Only A Fresh Install That Ticked It Gets A Desktop Shortcut
            Updater.Register(isInstall: download is not null && !Updater.IsAfterUpdate);
            Updater.DeleteOldUnpackedVersions();
            if (download is not null)
            {
                Updater.DeleteDownload(download);
            }
        });
    }

    private void Uninstall()
    {
        // A Copy Still Running Keeps Every File And Entry
        var uninstalled = Updater.Uninstall([AppInfo.LocalDirectory]);
        Updater.EndSetup();
        if (!uninstalled)
        {
            MessageBox.Show(
                "Close LetsPlay first, then uninstall it",
                AppInfo.DisplayName,
                MessageBoxButton.OK,
                MessageBoxImage.Warning
            );
            Shutdown(1);
            return;
        }

        MessageBox.Show(
            "LetsPlay is uninstalled",
            AppInfo.DisplayName,
            MessageBoxButton.OK,
            MessageBoxImage.Information
        );
        Updater.DeleteInstallAfterExit([AppInfo.LocalDirectory]);
        Shutdown();
    }

    private static string? WebViewVersion()
    {
        try
        {
            return
                CoreWebView2Environment.GetAvailableBrowserVersionString()
                    is { Length: > 0 } version
                ? version
                : null;
        }
        catch (WebView2RuntimeNotFoundException)
        {
            return null;
        }
    }

    private static string ProcessorText()
    {
        try
        {
            // Windows' Name, And One Key Per Logical Processor
            using var processors = Registry.LocalMachine.OpenSubKey(
                @"HARDWARE\DESCRIPTION\System\CentralProcessor"
            );
            using var first = processors?.OpenSubKey("0");
            var name = (first?.GetValue("ProcessorNameString") as string)?.Trim();
            return $"{name ?? "An Unknown Processor"} With {processors?.SubKeyCount ?? Environment.ProcessorCount} Threads";
        }
        catch (Exception exception) when (exception is SecurityException or IOException)
        {
            // Only Logged, Never Worth A Failed Start
            return $"An Unknown Processor With {Environment.ProcessorCount} Threads";
        }
    }

    // ASFW_ANY
    private const uint AnyProcess = uint.MaxValue;

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool AllowSetForegroundWindow(uint process);
}
