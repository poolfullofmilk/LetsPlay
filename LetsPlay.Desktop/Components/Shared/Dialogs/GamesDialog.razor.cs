using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class GamesDialog
{
    // As fewestGames In CursorParty.ts
    private const int Fewest = 5;

    private readonly HashSet<string> _skipped = [.. UserSettings.Load().SkippedGames ?? []];

    [Inject]
    public required Party Party { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    private int Left => GuideDialog.MiniGames.Count(game => !_skipped.Contains(game.Id));

    private Task ToggleAsync(string id)
    {
        if (!_skipped.Remove(id))
        {
            _skipped.Add(id);
        }

        return KeepAsync();
    }

    private Task AllOnAsync()
    {
        _skipped.Clear();
        return KeepAsync();
    }

    private Task KeepAsync()
    {
        // Kept For The Next Party Too
        (UserSettings.Load() with { SkippedGames = [.. _skipped] }).Save();
        return Party.SkipGamesAsync(_skipped);
    }
}
