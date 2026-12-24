using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class GamesDialog
{
    private const int Fewest = 5;

    private readonly HashSet<string> _skipped = Skipped();
    private readonly Dictionary<string, PickStats> _picks = Stats.Load().Picks ?? [];
    private string? _search;

    [Inject]
    public required Party Party { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    private int Left => GuideDialog.MiniGames.Count(IsOn);

    internal static string Summary()
    {
        var skipped = Skipped();
        return $"{GuideDialog.MiniGames.Count(game => !skipped.Contains(game.Id))} On";
    }

    private static HashSet<string> Skipped() => [.. UserSettings.Load().SkippedGames ?? []];

    private string PicksOf(GuideDialog.Game game) =>
        _picks.GetValueOrDefault(game.Id) is { } picks
            ? $"Picked {picks.Picked} of {picks.Offered}"
            : "-";

    private bool IsOn(GuideDialog.Game game) => !_skipped.Contains(game.Id);

    private bool MustStayOn(GuideDialog.Game game) => IsOn(game) && Left <= Fewest;

    private Task ToggleAsync(GuideDialog.Game game)
    {
        if (!_skipped.Remove(game.Id))
        {
            _skipped.Add(game.Id);
        }

        return KeepAsync();
    }

    private Task SwitchAllOnAsync()
    {
        _skipped.Clear();
        return KeepAsync();
    }

    private Task KeepAsync()
    {
        UserSettings.Update(settings => settings with { SkippedGames = [.. _skipped] });
        return Party.SkipGamesAsync(_skipped);
    }
}
