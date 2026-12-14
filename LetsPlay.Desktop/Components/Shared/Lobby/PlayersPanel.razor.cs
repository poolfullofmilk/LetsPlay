using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PlayersPanel
{
    // Ten At Most, The Host And Nine Friends
    public const int MostPlayers = 10;

    [Inject]
    public required Party Party { get; set; }

    [Parameter]
    public LobbyView? Lobby { get; set; }

    private bool _picking;

    // Five A Line, Each With Its Number
    private IEnumerable<(string Shape, int Index)[]> ShapeRows =>
        Lobby!.Shapes.Select((shape, index) => (shape, index)).Chunk(5);

    private IEnumerable<(string Colour, int Index)[]> ColourRows =>
        Lobby!.Colours.Select((colour, index) => (colour, index)).Chunk(5);

    private string ShapeOf(PlayerView player)
    {
        return Lobby!.Shapes[player.Shape];
    }

    private string ColourOf(PlayerView player)
    {
        return Lobby!.Colours[player.Colour];
    }

    private PlayerView? ShapeHolder(int shape)
    {
        return Lobby!.Players.FirstOrDefault(player => player.Shape == shape);
    }

    private PlayerView? ColourHolder(int colour)
    {
        return Lobby!.Players.FirstOrDefault(player => player.Colour == colour);
    }

    // Taken Ones Grey Out, Yours Darkens Like A Picked Item
    private static string? ChoiceStyle(string colour, PlayerView? holder, PlayerView you)
    {
        return holder is null ? $"color:{colour}"
            : holder == you ? $"color:{colour};background-color:var(--row-hover)"
            : null;
    }

    private void TogglePicking()
    {
        _picking = !_picking;
    }

    // The Popover Stays Open, So A Shape And A Colour Can Be Set In One Visit
    private Task TakeShapeAsync(int shape)
    {
        return Party.ChooseLookAsync(shape, null);
    }

    private Task TakeColourAsync(int colour)
    {
        return Party.ChooseLookAsync(null, colour);
    }

    // Who They Are, Then How They Are Linked
    private string AboutOf(PlayerView player)
    {
        string?[] parts =
        [
            player.Slot == Lobby!.You ? "You" : null,
            player.Slot == 0 ? "Host" : null,
            player.Route,
            player.Ping is { } ping ? $"{ping}ms" : null,
        ];
        return string.Join(", ", parts.Where(part => part is not null));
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
