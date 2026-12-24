using System.Runtime.CompilerServices;
using System.Security;
using System.Windows;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Session;
using LetsShared.Desktop.Interop;
using LetsShared.Desktop.Updates;
using LetsShared.Look;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Win32;
using NLog;
using NLog.Config;
using NLog.Targets.Wrappers;

namespace LetsPlay.Desktop;

public partial class App : Application
{
    private const int LogsKept = 30;
    private const double Gigabyte = 1024 * 1024 * 1024;

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    [ModuleInitializer]
    internal static void SetUpLogging()
    {
        LogManager
            .Setup()
            .LoadConfiguration(configuration =>
            {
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
                ShowSignalName = AppInfo.SignalName(Updater.ShowSignal),
                ExitSignalName = AppInfo.SignalName(Updater.ExitSignal, everyVersion: true),
                IsSandboxed = AppInfo.SandboxRoot is not null,
            }
        );
        base.OnStartup(eventArgs);
        Updater.ShowSetup(eventArgs.Args);
        ProcessStarts.DropWebViewVariables();
        if (eventArgs.Args.Contains(Updater.UninstallArgument) && Updater.CanInstall)
        {
            Shutdown(Updater.UninstallThenTell([AppInfo.LocalDirectory]));
            return;
        }

        var previousVersion = Updater.WaitForPreviousVersion(eventArgs.Args);
        if (Updater.MoveToInstallFolder(eventArgs.Args))
        {
            Shutdown();
            return;
        }

        if (!Updater.IsFirstInstance())
        {
            Shutdown();
            return;
        }

        if (PageWebView.RuntimeVersion() is not { } webView)
        {
            Updater.Tell(
                "LetsPlay needs the Microsoft Edge WebView2 runtime that comes with Windows 11",
                MessageBoxImage.Error
            );
            Shutdown(1);
            return;
        }

        LogFailures();
        LogStart(webView);
        try
        {
            var window = Build();
            MainWindow = window;
            Updater.Answer(Updater.App.ShowSignalName, window.ShowInFront);
            Updater.Answer(Updater.App.ExitSignalName, window.EndNow, once: true);
            window.ContentRendered += (_, _) => Updater.EndSetup();
            window.Show();
        }
        catch (Exception exception)
        {
            Updater.EndFailedStart(exception, previousVersion, AppInfo.LogsDirectory);
            Shutdown(1);
            return;
        }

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

    private static void LogStart(string webView)
    {
        s_logger.Info(
            $"Started {AppInfo.DisplayName}: Version={AppInfo.VersionText}, Windows={AppInfo.WindowsText}, DotNet={Environment.Version}, Sandboxed={AppInfo.SandboxRoot is not null}"
        );
        var memory = Math.Round(GC.GetGCMemoryInfo().TotalAvailableMemoryBytes / Gigabyte);
        s_logger.Info(
            $"Found The PC: Processor={ProcessorText()}, Memory={memory} GB, WebView2={webView}"
        );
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
        services.AddLook();
        return new MainWindow(services.BuildServiceProvider(), party);
    }

    private static void FinishInstall(string? download)
    {
        Updater.Register(isInstall: download is not null && !Updater.IsAfterUpdate);
        Updater.HoldUnpackedFiles();
        Updater.DeleteOldUnpackedVersions();
        if (download is not null)
        {
            Updater.DeleteDownload(download);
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
}
