using LetsPlay.Services.Storage;
using LetsShared.Look.Components;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class StatsDialog
{
    private static readonly SegmentedButtonOption<bool>[] s_views =
    [
        new(false, "Players"),
        new(true, "Mini Games"),
    ];

    private Row[] _players = [];
    private Record[] _records = [];
    private bool _showRecords;
    private string? _search;

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    protected override void OnInitialized()
    {
        var players = Stats.Load().Players;
        _players =
        [
            .. players
                .OrderByDescending(player => player.Value.PartiesWon)
                .ThenByDescending(player => player.Value.Games.Values.Sum(game => game.Won))
                .Select(player => RowOf(player.Key, player.Value)),
        ];
        _records =
        [
            .. GuideDialog.MiniGames.Select(game => RecordOf(game, players)).OfType<Record>(),
        ];
    }

    private static Row RowOf(string name, PlayerStats player)
    {
        var games = player.Games.Values;
        return new Row(
            name,
            [
                (player.PartiesWon, player.Parties),
                (games.Sum(game => game.Won), games.Sum(game => game.Played)),
            ],
            [MostOf(player, game => game.Played), MostOf(player, game => game.Won)]
        );
    }

    private static Record? RecordOf(GuideDialog.Game game, Dictionary<string, PlayerStats> players)
    {
        var holders = players
            .Where(player => player.Value.Games.ContainsKey(game.Id))
            .Select(player => (Name: player.Key, Stats: player.Value.Games[game.Id]))
            .OrderByDescending(holder => holder.Stats.BestScore)
            .ToArray();
        if (holders.Length == 0)
        {
            return null;
        }

        var (name, best) = holders[0];
        var isScored = best.BestScore is not null;
        return new Record(
            game,
            isScored ? best.BestResult : "-",
            isScored ? name : "-",
            holders.Max(holder => holder.Stats.Played)
        );
    }

    private static GuideDialog.Game? MostOf(PlayerStats player, Func<GameStats, int> count)
    {
        var most = player
            .Games.Where(game => count(game.Value) > 0)
            .OrderByDescending(game => count(game.Value))
            .FirstOrDefault()
            .Key;
        return GuideDialog.MiniGames.FirstOrDefault(game => game.Id == most);
    }

    private bool Matches(string name) =>
        name.Contains(_search?.Trim() ?? "", StringComparison.OrdinalIgnoreCase);

    private sealed record Row(
        string Name,
        (int Won, int Played)[] Wins,
        GuideDialog.Game?[] Favourites
    );

    private sealed record Record(GuideDialog.Game Game, string Result, string Name, int Played);
}
