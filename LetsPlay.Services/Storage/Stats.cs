using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;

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

public sealed record Stats(Dictionary<string, PlayerStats> Players)
{
    private static readonly string s_filePath = Path.Combine(AppInfo.DataDirectory, "stats.json");

    public static Stats Load()
    {
        return JsonFile.Load<Stats>(s_filePath) is { Players: not null } stats ? stats : new([]);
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

        return new Stats(players);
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

    public void Save()
    {
        JsonFile.Save(s_filePath, this);
    }
}
