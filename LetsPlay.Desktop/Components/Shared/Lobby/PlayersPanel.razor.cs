using LetsPlay.Data.ViewModels.Party;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PlayersPanel
{
    // Eight At Most, The Host And Seven Friends
    private const int MostPlayers = 8;

    [Parameter]
    public LobbyView? Lobby { get; set; }

    private string? Count => Lobby is null ? null : $"{Lobby.Players.Length} Of {MostPlayers}";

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
