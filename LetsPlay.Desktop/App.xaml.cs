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
using NLog.Config;
using NLog.Targets.Wrappers;

namespace LetsPlay.Desktop;

public partial class App : Application
{
    private const int LogsKept = 30;
    private const double Gigabyte = 1024 * 1024 * 1024;
    private const uint AnyProcess = uint.MaxValue;

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    private EventWaitHandle? _showSignal;
    private EventWaitHandle? _exitSignal;

    [ModuleInitializer]
    internal static void SetUpLogging()
    {
        LogManager
            .Setup()
            .LoadConfiguration(configuration =>
            {
                // The page's lines name players, so they never reach the day log a report is made from
                WriteDaily(configuration.ForLogger(Party.PageLogger), "Party", "party");
                configuration.ForLogger(Party.PageLogger).WriteToNil();
                WriteDaily(
                    configuration.ForLogger().FilterMinLevel(NLog.LogLevel.Debug),
                    "",
                    "log"
                );
            });
    }

    protected override void OnStartup(StartupEventArgs eventArgs)
    {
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
        Updater.ShowSetup(eventArgs.Args);
        DropOutsideBrowserSettings();
        if (eventArgs.Args.Contains(Updater.UninstallArgument) && Updater.CanInstall)
        {
            Uninstall();
            return;
        }

        var previousVersion = Updater.WaitForPreviousVersion(eventArgs.Args);
        if (Updater.MoveToInstallFolder(eventArgs.Args))
        {
            Shutdown();
            return;
        }

        if (!IsFirstInstance())
        {
            Updater.EndSetup();
            Shutdown();
            return;
        }

        if (WebViewVersion() is not { } webView)
        {
            Updater.EndSetup();
            Tell(
                "LetsPlay needs the Microsoft Edge WebView2 runtime that comes with Windows 11",
                MessageBoxImage.Error
            );
            Shutdown(1);
            return;
        }

        LogFailures();
        LogStart(webView);
        MainWindow window;
        try
        {
            window = Build();
        }
        catch (Exception exception)
            when (File.Exists(previousVersion) && previousVersion != Environment.ProcessPath)
        {
            s_logger.Fatal(exception, "Failed To Start");
            Updater.EndSetup();
            Updater.Launch(previousVersion);
            Shutdown(1);
            return;
        }

        MainWindow = window;
        OnSignal(_showSignal!, window.ShowInFront, once: false);
        _exitSignal = new(false, EventResetMode.AutoReset, Updater.App.ExitSignalName);
        OnSignal(_exitSignal, window.EndNow, once: true);
        window.ContentRendered += (_, _) => Updater.EndSetup();
        window.Show();
        _ = Task.Run(() => FinishInstall(Updater.DownloadOf(eventArgs.Args)));
    }

    private static void WriteDaily(
        ISetupConfigurationLoggingRuleBuilder logger,
        string folder,
        string name
    )
    {
        logger
            .WriteToFile(
                Path.Combine(AppInfo.LogsDirectory, folder, name + "-${shortdate}.txt"),
                maxArchiveFiles: LogsKept
            )
            .WithAsync(AsyncTargetWrapperOverflowAction.Grow);
    }

    private static void DropOutsideBrowserSettings()
    {
#if !DEBUG
        foreach (var name in Environment.GetEnvironmentVariables().Keys.OfType<string>())
        {
            if (name.StartsWith("WEBVIEW2_", StringComparison.OrdinalIgnoreCase))
            {
                Environment.SetEnvironmentVariable(name, null);
            }
        }
#endif
    }

    private static string? WebViewVersion()
    {
        try
        {
            var version = CoreWebView2Environment.GetAvailableBrowserVersionString();
            return string.IsNullOrEmpty(version) ? null : version;
        }
        catch (WebView2RuntimeNotFoundException)
        {
            return null;
        }
    }

    private static void LogStart(string webView)
    {
        var sandboxed = AppInfo.SandboxRoot is null ? "" : ", Sandboxed";
        s_logger.Info(
            $"Started {AppInfo.DisplayName} {AppInfo.VersionText} On {AppInfo.WindowsText}, .NET {Environment.Version}{sandboxed}"
        );
        var memory = Math.Round(GC.GetGCMemoryInfo().TotalAvailableMemoryBytes / Gigabyte);
        s_logger.Info($"Found {ProcessorText()}, {memory} GB Of Memory And WebView2 {webView}");
    }

    private static string ProcessorText()
    {
        string? name = null;
        try
        {
            using var processor = Registry.LocalMachine.OpenSubKey(
                @"HARDWARE\DESCRIPTION\System\CentralProcessor\0"
            );
            name = (processor?.GetValue("ProcessorNameString") as string)?.Trim();
        }
        catch (Exception exception) when (exception is SecurityException or IOException) { }

        return $"{name ?? "An Unknown Processor"} With {Environment.ProcessorCount} Threads";
    }

    private static MainWindow Build()
    {
        var party = new Party();
        var services = new ServiceCollection();
        services.AddSingleton(party);
        services.AddWpfBlazorWebView();
#if DEBUG
        services.AddBlazorWebViewDeveloperTools();
#endif
        services.AddMudServices(configuration =>
            AppTheme.SetSnackbars(configuration.SnackbarConfiguration)
        );
        return new MainWindow(services.BuildServiceProvider(), party);
    }

    private static void FinishInstall(string? download)
    {
        Updater.Register(isInstall: download is not null && !Updater.IsAfterUpdate);
        Updater.DeleteOldUnpackedVersions();
        if (download is not null)
        {
            Updater.DeleteDownload(download);
        }
    }

    private static void Tell(string text, MessageBoxImage icon) =>
        MessageBox.Show(text, AppInfo.DisplayName, MessageBoxButton.OK, icon);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool AllowSetForegroundWindow(uint process);

    private bool IsFirstInstance()
    {
        try
        {
            _showSignal = new EventWaitHandle(
                false,
                EventResetMode.AutoReset,
                AppInfo.SignalName(Updater.ShowSignal),
                out var isFirst
            );
            if (!isFirst)
            {
                // Without this hand over the first window only flashes in the taskbar
                _ = AllowSetForegroundWindow(AnyProcess);
                _showSignal.Set();
            }

            return isFirst;
        }
        catch (UnauthorizedAccessException)
        {
            s_logger.Warn("Found Another Copy Running");
            return false;
        }
    }

    private void LogFailures()
    {
        AppDomain.CurrentDomain.UnhandledException += (_, failed) =>
        {
            s_logger.Fatal(failed.ExceptionObject as Exception, "Crashed");
            LogManager.Shutdown();
        };
        DispatcherUnhandledException += (_, failed) =>
        {
            failed.Handled = true;
            s_logger.Error(failed.Exception, "Failed In The Page");
        };
        TaskScheduler.UnobservedTaskException += (_, failed) =>
        {
            s_logger.Error(failed.Exception, "Failed In A Background Task");
            failed.SetObserved();
        };
    }

    private void OnSignal(EventWaitHandle signal, Action act, bool once) =>
        ThreadPool.RegisterWaitForSingleObject(
            signal,
            (_, _) => Dispatcher.InvokeAsync(act),
            null,
            Timeout.Infinite,
            once
        );

    private void Uninstall()
    {
        var uninstalled = Updater.Uninstall([AppInfo.LocalDirectory]);
        Updater.EndSetup();
        if (!uninstalled)
        {
            Tell("Close LetsPlay before you uninstall it", MessageBoxImage.Warning);
            Shutdown(1);
            return;
        }

        Tell("LetsPlay is uninstalled", MessageBoxImage.Information);
        Updater.DeleteInstallAfterExit([AppInfo.LocalDirectory]);
        Shutdown();
    }
}
