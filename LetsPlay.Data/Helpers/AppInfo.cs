using System.Reflection;
using System.Security.Cryptography;
using System.Text;

namespace LetsPlay.Data.Helpers;

public static class AppInfo
{
    public const string DisplayName = "LetsPlay";
    public const string Author = "Poolfullofmilk";

    // The Shared Relay's LetsPlay Rooms, A Setting Can Name Another
    public const string DefaultServer = "wss://letsrelay.azurewebsites.net/letsplay";

    public static Version Version { get; } =
        Assembly.GetEntryAssembly()?.GetName().Version ?? new Version(0, 0);

    // Shown Like The Release Tags, v1.0.1 Or v1.1
    public static string VersionText { get; } = "v" + Version.ToString(Version.Build > 0 ? 3 : 2);

    // Built From This Commit, GitHub Lists What Changed Since
    public static string? Commit { get; } =
        Assembly
            .GetEntryAssembly()
            ?.GetCustomAttributes<AssemblyMetadataAttribute>()
            .FirstOrDefault(attribute => attribute.Key == "Commit")
            ?.Value;

    // Windows 11 Keeps The Old Version Number, Its Build Tells
    public static string WindowsText { get; } =
        $"Windows 11 Build {Environment.OSVersion.Version.Build}";

    // Debug Builds Never Touch The Released App's Files
#if DEBUG
    public const string FolderName = "LetsPlay Debug";
#else
    public const string FolderName = "LetsPlay";
#endif

    public const string RepositoryUrl = "https://github.com/poolfullofmilk/LetsPlay";

    // Redirects To The Newest Release, Which Is How Updates Are Found
    public const string ReleasesPage = RepositoryUrl + "/releases/latest";
    private const string RepositoryApiUrl = "https://api.github.com/repos/poolfullofmilk/LetsPlay/";
    public const string ReleaseApiUrl = RepositoryApiUrl + "releases/tags/";
    public const string CompareApiUrl = RepositoryApiUrl + "compare/";

    // Where The Exe Lives, Wherever It Was First Run From, One Name For Every Version
    public static readonly string InstallDirectory = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Programs",
        DisplayName
    );
    public static readonly string InstallPath = Path.Combine(
        InstallDirectory,
        DisplayName + ".exe"
    );

    // Tests Keep Every Write Under This Folder
    public static readonly string? SandboxRoot = TestSwitch("LETSPLAY_ROOT") is { } root
        ? Path.GetFullPath(root)
        : null;

    // Relayed Only, The Path A Strict Network Leaves
    public static readonly bool ForceTurn = TestSwitch("LETSPLAY_FORCE_TURN") is not null;

    public static string? TestSwitch(string name)
    {
        // Debug Builds Read Test Switches, Release Builds Never Do
#if DEBUG
        return Environment.GetEnvironmentVariable(name) is { Length: > 0 } value ? value : null;
#else
        _ = name;
        return null;
#endif
    }

    // Settings
    public static readonly string DataDirectory = Path.Combine(
        BaseOf(Environment.SpecialFolder.ApplicationData, "AppData"),
        FolderName
    );

    // The Browser Profile, Disposable
    public static readonly string LocalDirectory = Path.Combine(
        BaseOf(Environment.SpecialFolder.LocalApplicationData, "LocalAppData"),
        FolderName
    );

    // On This PC Only, Never Synced Like Documents
    public static readonly string LogsDirectory = Path.Combine(LocalDirectory, "Logs");

    public static string SignalName(string signal, bool everyVersion = false)
    {
        // Each Version Its Own: A New Download Started Beside The Old Window Opens, Where It Only Showed The Old One Again
        // Exit Is Heard By Every Version, So A Newer Install Or The Uninstall Reaches Whichever Runs
        // A Sandbox Gets Its Own Too, Tests Never Reach The App
        if (SandboxRoot is not { } sandbox)
        {
            return everyVersion ? $"{FolderName}.{signal}" : $"{FolderName}.{VersionText}.{signal}";
        }

        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(sandbox.ToUpperInvariant()));
        return $"{FolderName}.{VersionText}.{Convert.ToHexString(hash)[..16]}.{signal}";
    }

    private static string BaseOf(Environment.SpecialFolder folder, string sandboxName)
    {
        return SandboxRoot is { } sandbox
            ? Path.Combine(sandbox, sandboxName)
            : Environment.GetFolderPath(folder);
    }
}
