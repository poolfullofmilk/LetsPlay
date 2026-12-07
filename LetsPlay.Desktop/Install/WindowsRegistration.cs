using LetsPlay.Data.Helpers;
using Microsoft.Win32;
using NLog;

namespace LetsPlay.Desktop.Install;

// The Start Menu And Desktop Shortcuts And The Entry In Settings, Apps, Like LetsClip's
public static class WindowsRegistration
{
    private const string UninstallKeyPath =
        @"Software\Microsoft\Windows\CurrentVersion\Uninstall\" + AppInfo.DisplayName;
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    // The Owner's 01 Apps Folder Where It Exists, Else Programs
    private static readonly string s_programs = Environment.GetFolderPath(
        Environment.SpecialFolder.Programs
    );
    private static readonly string s_shortcutPath = Path.Combine(
        Directory.Exists(Path.Combine(s_programs, "01 Apps"))
            ? Path.Combine(s_programs, "01 Apps")
            : s_programs,
        $"{AppInfo.DisplayName}.lnk"
    );

    // Named Without A Version, Made Once When Installed
    private static readonly string s_desktopShortcutPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
        $"{AppInfo.DisplayName}.lnk"
    );

    // Debug Builds And Test Runs Never Register With Windows, Nor A Copy Run From Elsewhere
#if DEBUG
    internal static bool Registers { get; } = false;
#else
    internal static bool Registers { get; } =
        AppInfo.SandboxRoot is null
        && string.Equals(
            Environment.ProcessPath,
            AppInfo.InstallPath,
            StringComparison.OrdinalIgnoreCase
        );
#endif

    public static void Apply(bool isInstall)
    {
        if (!Registers)
        {
            return;
        }

        try
        {
            // Rewritten Every Launch, It Points Where This Exe Runs
            WriteShortcut(s_shortcutPath);

            // Kept Current After, Never Brought Back Once Deleted
            if (isInstall || File.Exists(s_desktopShortcutPath))
            {
                WriteShortcut(s_desktopShortcutPath);
            }

            WriteUninstallEntry();
        }
        catch (Exception exception)
        {
            // A Locked Registry Never Stops A Party
            s_logger.Warn($"Failed To Register With Windows {exception.GetType().Name}");
        }
    }

    public static void Remove()
    {
        // Every Trace Windows Keeps
        try
        {
            Registry.CurrentUser.DeleteSubKeyTree(UninstallKeyPath, throwOnMissingSubKey: false);
            File.Delete(s_shortcutPath);
            File.Delete(s_desktopShortcutPath);
        }
        catch (Exception exception)
        {
            // Whatever Stays Is Harmless Without The Exe, Uninstall Goes On
            s_logger.Warn($"Failed To Unregister From Windows {exception.GetType().Name}");
        }
    }

    private static void WriteUninstallEntry()
    {
        // Listed In Settings, Apps, With Its Size And Uninstall
        var executable = Environment.ProcessPath!;
        using var key = Registry.CurrentUser.CreateSubKey(UninstallKeyPath);
        key.SetValue("DisplayName", AppInfo.DisplayName);
        key.SetValue("DisplayVersion", AppInfo.VersionText.TrimStart('v'));
        key.SetValue("Publisher", AppInfo.Author);
        key.SetValue("DisplayIcon", executable);
        key.SetValue("InstallLocation", Path.GetDirectoryName(executable)!);
        key.SetValue("UninstallString", $"\"{executable}\" {Updater.UninstallArgument}");
        key.SetValue("URLInfoAbout", AppInfo.RepositoryUrl);
        key.SetValue("NoModify", 1, RegistryValueKind.DWord);
        key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        key.SetValue("EstimatedSize", SizeInKilobytes(executable), RegistryValueKind.DWord);
    }

    private static int SizeInKilobytes(string executable)
    {
        // The Exe And What It Unpacked, Both Are On Disk
        var unpacked = new DirectoryInfo(AppContext.BaseDirectory);
        var bytes =
            new FileInfo(executable).Length
            + unpacked.EnumerateFiles("*", SearchOption.AllDirectories).Sum(file => file.Length);
        return (int)Math.Min(int.MaxValue, bytes / 1024);
    }

    private static void WriteShortcut(string path)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);

        // WScript Shell Writes Shortcuts Without A Package
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")!)!;
        var shortcut = shell.CreateShortcut(path);
        shortcut.TargetPath = Environment.ProcessPath;
        shortcut.Description = AppInfo.DisplayName;
        shortcut.Save();
    }
}
