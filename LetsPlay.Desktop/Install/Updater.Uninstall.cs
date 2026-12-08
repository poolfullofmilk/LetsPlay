using System.ComponentModel;
using System.Diagnostics;
using LetsPlay.Data.Helpers;

namespace LetsPlay.Desktop.Install;

public static partial class Updater
{
    public static void Uninstall()
    {
        // Every Running LetsPlay Exits First, So Its Files Let Go
        Signal(ExitSignal);
        WaitForOtherCopies();
        WindowsRegistration.Remove();

        // Logs And The Browser Profile, Rebuilt By Any Start; The Name In Settings Stays
        DeleteFolder(AppInfo.LocalDirectory);
        DeleteOldUnpackedVersions();
    }

    public static void DeleteInstallAfterExit()
    {
        // A Running Exe Cannot Delete Itself, Cmd Does It After
        if (!CanInstall)
        {
            return;
        }

        // The Install Folder, The Logs And Browser Profile Again (The Browser Lets Go A Moment After The App) And What This Exe Unpacked
        List<string> folders = [AppInfo.InstallDirectory, AppInfo.LocalDirectory];
        var unpacked = new DirectoryInfo(
            Path.TrimEndingDirectorySeparator(AppContext.BaseDirectory)
        ).Parent;
        if (unpacked is { Parent.Name: ".net" } && IsUnpackedName(unpacked.Name))
        {
            folders.Add(unpacked.FullName);
        }

        var removals = string.Join(" & ", folders.Select(folder => $"rmdir /s /q \"{folder}\""));
        // Cmd Reads Its Line Raw, Quoted Paths Only
        Process
            .Start(
                new ProcessStartInfo("cmd.exe", $"/c ping -n 4 127.0.0.1 > nul & {removals}")
                {
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WorkingDirectory = Path.GetTempPath(),
                }
            )
            ?.Dispose();
    }

    private static void WaitForOtherCopies()
    {
        // Debug And Sandboxed Runs Never Signal The Installed Copy
        if (!WindowsRegistration.Registers)
        {
            return;
        }

        // Every Other LetsPlay, Any Version, Was Asked At Once, So A Few Seconds In All, Then The Uninstall Goes On
        var waited = Stopwatch.StartNew();
        foreach (var process in Process.GetProcesses())
        {
            using (process)
            {
                if (process.Id != Environment.ProcessId && IsUnpackedName(process.ProcessName))
                {
                    try
                    {
                        var left = s_uninstallWait - waited.Elapsed;
                        process.WaitForExit(left > TimeSpan.Zero ? left : TimeSpan.Zero);
                    }
                    catch (Exception exception)
                        when (exception is Win32Exception or InvalidOperationException)
                    {
                        // Gone Meanwhile
                    }
                }
            }
        }
    }

    private static void DeleteFolder(string folder)
    {
        try
        {
            if (Directory.Exists(folder))
            {
                Directory.Delete(folder, recursive: true);
            }
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            // A Locked Leftover Harms Nothing
        }
    }
}
