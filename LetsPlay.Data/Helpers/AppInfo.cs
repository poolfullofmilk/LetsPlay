using System.Reflection;
using System.Security.Cryptography;
using System.Text;

namespace LetsPlay.Data.Helpers;

public static class AppInfo
{
    public const string DisplayName = "LetsPlay";
    public const string Author = "Poolfullofmilk";

    public const string DefaultServer = "wss://letsrelay.azurewebsites.net/letsplay";

    public static Version Version { get; } =
        Assembly.GetEntryAssembly()?.GetName().Version ?? new Version(0, 0);

    public static string VersionText { get; } = "v" + Version.ToString(Version.Build > 0 ? 3 : 2);

    public static string? Commit { get; } =
        Assembly
            .GetEntryAssembly()
            ?.GetCustomAttributes<AssemblyMetadataAttribute>()
            .FirstOrDefault(attribute => attribute.Key == "Commit")
            ?.Value;

    public static string WindowsText { get; } =
        $"Windows 11 Build {Environment.OSVersion.Version.Build}";

#if DEBUG
    public const string FolderName = "LetsPlay Debug";
#else
    public const string FolderName = "LetsPlay";
#endif

    public static readonly string? SandboxRoot = TestSwitch("LETSPLAY_ROOT") is { } root
        ? Path.GetFullPath(root)
        : null;

    public static readonly bool ForceTurn = TestSwitch("LETSPLAY_FORCE_TURN") is not null;

    public static string? TestSwitch(string name)
    {
#if DEBUG
        return Environment.GetEnvironmentVariable(name) is { Length: > 0 } value ? value : null;
#else
        _ = name;
        return null;
#endif
    }

    public static readonly string DataDirectory = Path.Combine(
        BaseOf(Environment.SpecialFolder.ApplicationData, "AppData"),
        FolderName
    );

    public static readonly string LocalDirectory = Path.Combine(
        BaseOf(Environment.SpecialFolder.LocalApplicationData, "LocalAppData"),
        FolderName
    );

    public static readonly string LogsDirectory = Path.Combine(LocalDirectory, "Logs");

    public static string SignalName(string signal, bool everyVersion = false)
    {
        // Every version hears Exit, so a newer install reaches whichever runs; Show is each version's own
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
