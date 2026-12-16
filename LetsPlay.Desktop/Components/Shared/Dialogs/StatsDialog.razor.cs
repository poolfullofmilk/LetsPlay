using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class StatsDialog
{
    private Row[] _players = [];
    private Record[] _records = [];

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
            .. GuideDialog
                .MiniGames.Select(game => RecordOf(game.Id, game.Title, players))
                .OfType<Record>(),
        ];
    }

    private static Row RowOf(string name, PlayerStats player)
    {
        var games = player.Games.Values;
        return new Row(
            name,
            $"{player.PartiesWon} of {player.Parties}",
            $"{games.Sum(game => game.Won)} of {games.Sum(game => game.Played)}",
            MostOf(player, game => game.Played),
            MostOf(player, game => game.Won)
        );
    }

    private static Record? RecordOf(
        string id,
        string title,
        Dictionary<string, PlayerStats> players
    )
    {
        var holders = players
            .Where(player => player.Value.Games.ContainsKey(id))
            .Select(player => (Name: player.Key, Stats: player.Value.Games[id]))
            .OrderByDescending(holder => holder.Stats.BestScore)
            .ToArray();
        return holders.Length == 0
            ? null
            : new Record(
                title,
                holders[0].Stats.BestResult,
                holders[0].Name,
                holders.Max(holder => holder.Stats.Played)
            );
    }

    private static string MostOf(PlayerStats player, Func<GameStats, int> count)
    {
        var most = player
            .Games.Where(game => count(game.Value) > 0)
            .OrderByDescending(game => count(game.Value))
            .FirstOrDefault()
            .Key;
        return GuideDialog.MiniGames.FirstOrDefault(game => game.Id == most).Title ?? "-";
    }

    private sealed record Row(
        string Name,
        string Parties,
        string Games,
        string MostPlayed,
        string BestAt
    );

    private sealed record Record(string Title, string Result, string Name, int Played);
}
