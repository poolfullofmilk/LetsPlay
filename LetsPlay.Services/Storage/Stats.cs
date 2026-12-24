using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;
using LetsShared.Desktop;

namespace LetsPlay.Services.Storage;

public sealed record GameStats(int Played, int Won, double? BestScore, string BestResult)
{
    public GameStats With(CountedRow row)
    {
        var counted = this with { Played = Played + 1, Won = Won + (row.Won ? 1 : 0) };
        return row.Score > (BestScore ?? double.NegativeInfinity)
            ? counted with
            {
                BestScore = row.Score,
                BestResult = row.Result,
            }
            : counted;
    }
}

public sealed record PlayerStats(int Parties, int PartiesWon, Dictionary<string, GameStats> Games)
{
    public PlayerStats WithParty(CountedRow row)
    {
        return this with { Parties = Parties + 1, PartiesWon = PartiesWon + (row.Won ? 1 : 0) };
    }

    public PlayerStats WithGame(string id, CountedRow row)
    {
        var game = Games.GetValueOrDefault(id) ?? new GameStats(0, 0, null, "");
        return this with { Games = new(Games) { [id] = game.With(row) } };
    }
}

public sealed record PickStats(int Offered, int Picked);

public sealed record Stats(
    Dictionary<string, PlayerStats> Players,
    Dictionary<string, PickStats>? Picks = null
)
{
    private const int LongestGame = 40;

    private static readonly string s_filePath = Path.Combine(AppInfo.DataDirectory, "stats.json");

    public static Stats Load()
    {
        return Filled(JsonFile.Load(s_filePath, new Stats([])));
    }

    public static void Update(Func<Stats, Stats> change)
    {
        JsonFile.Update(s_filePath, new Stats([]), stats => change(Filled(stats)));
    }

    private static Stats Filled(Stats stats)
    {
        return stats.Players is null ? new([]) : stats;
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

            var player = players.GetValueOrDefault(name) ?? new PlayerStats(0, 0, []);
            players[name] = counted.IsWholeParty
                ? player.WithParty(row)
                : player.WithGame(counted.Game, row);
        }

        return this with
        {
            Players = players,
        };
    }

    public static bool IsGame(string? id) =>
        id is { Length: > 0 and <= LongestGame } && id.All(char.IsAsciiLetter);

    public Stats WithPick(string game, string over)
    {
        var picks = new Dictionary<string, PickStats>(Picks ?? []);
        foreach (var id in new[] { game, over })
        {
            var was = picks.GetValueOrDefault(id) ?? new PickStats(0, 0);
            picks[id] = new PickStats(was.Offered + 1, was.Picked + (id == game ? 1 : 0));
        }

        return this with
        {
            Picks = picks,
        };
    }

    public string[] BeatenBy(CountedView counted) =>
        [
            .. counted
                .Rows.Select(row => (Name: PlayerName.Clean(row.Name), row.Score))
                .Where(row =>
                    row.Name is not null
                    && Players.GetValueOrDefault(row.Name)?.Games.GetValueOrDefault(counted.Game)
                        is { BestScore: { } best }
                    && row.Score > best
                )
                .Select(row => row.Name!),
        ];
}
