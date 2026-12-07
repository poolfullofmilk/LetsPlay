using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PlayersPanel
{
    // Eight At Most, The Host And Seven Friends
    private const int MostPlayers = 8;

    [Inject]
    public required Party Party { get; set; }

    [Parameter]
    public LobbyView? Lobby { get; set; }

    private bool _picking;

    private string? Count => Lobby is null ? null : $"{Lobby.Players.Length} Of {MostPlayers}";

    // Four Looks A Row, Each With Its Index
    private IEnumerable<(LookView Look, int Index)[]> LookRows =>
        Lobby!.Looks.Select((look, index) => (look, index)).Chunk(4);

    private PlayerView? OwnerOf(int look)
    {
        return Lobby!.Players.FirstOrDefault(player => player.Look == look);
    }

    // Taken Ones Grey Out, Yours Sits On A Tonal Fill
    private static string? ChoiceStyle(LookView look, PlayerView? owner, PlayerView you)
    {
        return owner is null ? $"color:{look.Colour}"
            : owner == you ? $"color:{look.Colour};background-color:var(--tonal-info)"
            : null;
    }

    private void TogglePicking()
    {
        _picking = !_picking;
    }

    private async Task TakeAsync(int look)
    {
        _picking = false;
        await Party.ChooseLookAsync(look);
    }

    private static (string Text, Color Color) StateOf(PlayerView player)
    {
        // The One Thing That Matters Most About Them Now
        return player switch
        {
            { Reconnecting: true } => ("Reconnecting", Color.Warning),
            { Away: true } => ("Away", Color.Warning),
            { Watching: true } => ("Watching", Color.Info),
            { Ready: true } => ("Ready", Color.Success),
            _ => ("Not Ready", Color.Default),
        };
    }
}
