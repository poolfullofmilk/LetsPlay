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

    [JsonIgnore]
    public Uri ServerUri =>
        Uri.TryCreate(Server, UriKind.Absolute, out var server)
            ? server
            : new Uri(AppInfo.DefaultServer);

    [JsonIgnore]
    public string NameOrDefault => PlayerName.Clean(Name) ?? PlayerName.Default;

    public static UserSettings Load()
    {
        var settings = JsonFile.Load<UserSettings>(s_filePath) ?? new();
        return settings.InstallId is null
            ? Keep(settings with { InstallId = Guid.NewGuid().ToString("N") })
            : settings;
    }

    public static void Update(Func<UserSettings, UserSettings> change)
    {
        Keep(change(Load()));
    }

    private static UserSettings Keep(UserSettings settings)
    {
        JsonFile.Save(s_filePath, settings);
        return settings;
    }
}
