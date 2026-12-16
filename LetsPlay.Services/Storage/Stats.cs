using System.Text.Json;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;
using NLog;

namespace LetsPlay.Services.Storage;

public sealed record GameStats(int Played, int Won, double? BestScore, string BestResult);

public sealed record PlayerStats(int Parties, int PartiesWon, Dictionary<string, GameStats> Games);

public sealed record Stats(Dictionary<string, PlayerStats> Players)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly string s_filePath = Path.Combine(AppInfo.DataDirectory, "stats.json");

    public static Stats Load()
    {
        if (!File.Exists(s_filePath))
        {
            return new Stats([]);
        }

        try
        {
            return
                JsonSerializer.Deserialize<Stats>(File.ReadAllText(s_filePath))
                    is { Players: not null } stats
                ? stats
                : new Stats([]);
        }
        catch (Exception exception)
            when (exception is IOException or UnauthorizedAccessException or JsonException)
        {
            s_logger.Warn($"Failed To Read The Stats: Error={exception.GetType().Name}");
            KeepDamaged();
            return new Stats([]);
        }
    }

    public Stats With(CountedView counted)
    {
        var players = new Dictionary<string, PlayerStats>(Players);
        foreach (var row in counted.Rows)
        {
            if (PlayerName.Clean(row.Name) is not { } name)
            {
                continue;
            }

            var won = row.Won ? 1 : 0;
            var player = players.GetValueOrDefault(name) ?? new PlayerStats(0, 0, []);
            if (counted.Game.Length == 0)
            {
                players[name] = player with
                {
                    Parties = player.Parties + 1,
                    PartiesWon = player.PartiesWon + won,
                };
                continue;
            }

            var game = player.Games.GetValueOrDefault(counted.Game)
                ?? new GameStats(0, 0, null, "");
            var isBest = row.Score > (game.BestScore ?? double.NegativeInfinity);
            players[name] = player with
            {
                Games = new(player.Games)
                {
                    [counted.Game] = new GameStats(
                        game.Played + 1,
                        game.Won + won,
                        isBest ? row.Score : game.BestScore,
                        isBest ? row.Result : game.BestResult
                    ),
                },
            };
        }

        return new Stats(players);
    }

    public void Save()
    {
        try
        {
            // Written Whole Then Swapped In, Never Half A File
            Directory.CreateDirectory(AppInfo.DataDirectory);
            var temporary = s_filePath + ".tmp";
            File.WriteAllText(temporary, JsonSerializer.Serialize(this));
            File.Move(temporary, s_filePath, overwrite: true);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            s_logger.Warn($"Failed To Save The Stats: Error={exception.GetType().Name}");
        }
    }

    private static void KeepDamaged()
    {
        try
        {
            // Kept Beside, So Nothing Played Is Ever Lost
            File.Copy(s_filePath, $"{s_filePath}.{DateTime.Now:yyyyMMddHHmmss}.damaged");
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            s_logger.Warn($"Failed To Keep The Damaged Stats: Error={exception.GetType().Name}");
        }
    }
}
