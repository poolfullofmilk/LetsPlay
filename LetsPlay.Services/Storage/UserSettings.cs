using System.Text.Json.Serialization;
using LetsPlay.Data.Helpers;
using LetsShared.Desktop;

namespace LetsPlay.Services.Storage;

public sealed record UserSettings(
    string? Server = null,
    WindowBounds? Window = null,
    string? Name = null,
    string? SeenCommit = null,
    string? InstallId = null,
    string? RejoinCode = null,
    DateTimeOffset RejoinUntil = default,
    double EffectsVolume = 0.6,
    double MusicVolume = 0.3,
    int Hat = 0,
    string[]? SkippedGames = null,
    bool Surprises = true
)
{
    private static readonly string s_filePath = Path.Combine(
        AppInfo.DataDirectory,
        "settings.json"
    );
    private static readonly string s_newId = Guid.NewGuid().ToString("N");

    [JsonIgnore]
    public Uri ServerUri =>
        Uri.TryCreate(Server, UriKind.Absolute, out var server)
            ? server
            : new Uri(AppInfo.DefaultServer);

    [JsonIgnore]
    public string NameOrDefault => PlayerName.Clean(Name) ?? PlayerName.Default;

    public static UserSettings Load()
    {
        return WithId(JsonFile.Load(s_filePath, new UserSettings()));
    }

    public static void Update(Func<UserSettings, UserSettings> change)
    {
        JsonFile.Update(s_filePath, new UserSettings(), settings => change(WithId(settings)));
    }

    private static UserSettings WithId(UserSettings settings)
    {
        return settings with { InstallId = settings.InstallId ?? s_newId };
    }
}
