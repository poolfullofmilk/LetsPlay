using System.Text.Json;
using System.Text.Json.Serialization;
using LetsPlay.Data.Helpers;
using LetsShared.Desktop;
using NLog;

namespace LetsPlay.Services.Storage;

public sealed record UserSettings(
    string? Server = null,
    WindowBounds? Window = null,
    string? Name = null,
    // The Build Whose Changes Were Last Shown
    string? SeenCommit = null,
    // Made Once, So Seats Follow This PC, Not A Name
    string? InstallId = null,
    // The Party To Rejoin, While Its Code May Work
    string? RejoinCode = null,
    DateTimeOffset RejoinUntil = default,
    // Loudness From 0 To 1, In Tenths
    double EffectsVolume = 0.6,
    double MusicVolume = 0.3,
    // Worn In Every Party, 0 Is None
    int Hat = 0,
    int Trail = 0,
    // The Host's Own Choices Of Games And Twists
    string[]? SkippedGames = null,
    bool Surprises = true
)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly string s_filePath = Path.Combine(
        AppInfo.DataDirectory,
        "settings.json"
    );
    private static readonly JsonSerializerOptions s_json = new() { WriteIndented = true };

    // Your Own Relay From Settings, Else The One Built In
    [JsonIgnore]
    public Uri ServerUri =>
        Uri.TryCreate(Server, UriKind.Absolute, out var server)
            ? server
            : new Uri(AppInfo.DefaultServer);

    // What Friends See, Your Windows Name Until You Pick One
    [JsonIgnore]
    public string NameOrDefault => PlayerName.Clean(Name) ?? PlayerName.Default;

    public static UserSettings Load()
    {
        var settings = Read();
        if (settings.InstallId is not null)
        {
            return settings;
        }

        settings = settings with { InstallId = Guid.NewGuid().ToString("N") };
        settings.Save();
        return settings;
    }

    private static UserSettings Read()
    {
        try
        {
            return JsonSerializer.Deserialize<UserSettings>(File.ReadAllText(s_filePath)) ?? new();
        }
        catch (Exception exception)
            when (exception is IOException or UnauthorizedAccessException or JsonException)
        {
            // Missing Or Broken, The Defaults Stand
            return new();
        }
    }

    public void Save()
    {
        try
        {
            // Written Whole Then Swapped In, Never Half A File
            Directory.CreateDirectory(AppInfo.DataDirectory);
            var temporary = s_filePath + ".tmp";
            File.WriteAllText(temporary, JsonSerializer.Serialize(this, s_json));
            File.Move(temporary, s_filePath, overwrite: true);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            s_logger.Warn($"Failed To Save Settings {exception.GetType().Name}");
        }
    }
}
