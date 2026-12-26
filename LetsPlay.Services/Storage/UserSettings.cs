using System.Text.Json.Serialization;
using LetsPlay.Data.Enums;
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
    bool EffectsMuted = false,
    double MusicVolume = 0.3,
    bool MusicMuted = false,
    [property: JsonConverter(typeof(JsonNumberEnumConverter<GraphicsQuality>))]
        GraphicsQuality? Graphics = null,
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

    [JsonIgnore]
    public double EffectsLevel => EffectsMuted ? 0 : EffectsVolume;

    [JsonIgnore]
    public double MusicLevel => MusicMuted ? 0 : MusicVolume;

    public static UserSettings Load()
    {
        return Complete(JsonFile.Load(s_filePath, new UserSettings()));
    }

    public static void Update(Func<UserSettings, UserSettings> change)
    {
        JsonFile.Update(s_filePath, new UserSettings(), settings => change(Complete(settings)));
    }

    private static UserSettings Complete(UserSettings settings)
    {
        var fresh = new UserSettings();
        var (effects, music) = (settings.EffectsVolume, settings.MusicVolume);
        return settings with
        {
            InstallId = settings.InstallId ?? s_newId,
            EffectsVolume = effects > 0 ? effects : fresh.EffectsVolume,
            EffectsMuted = settings.EffectsMuted || effects <= 0,
            MusicVolume = music > 0 ? music : fresh.MusicVolume,
            MusicMuted = settings.MusicMuted || music <= 0,
        };
    }
}
