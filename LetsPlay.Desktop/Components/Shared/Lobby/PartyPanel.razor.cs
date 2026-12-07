using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PartyPanel : IDisposable
{
    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private LobbyView? Lobby => Party.Lobby;

    private bool IsReady =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == Lobby.You)?.Ready == true;

    private string HostName =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == 0)?.Name ?? "-";

    private string RoomText =>
        Party.Room switch
        {
            RoomState.Offline => "Cannot Reach The Server, Trying Again",
            RoomState.Locked => "Locked, Nobody New Can Join",
            RoomState.Full => "Party Full",
            RoomState.Outdated => "Update To Let Friends Join",
            _ => "",
        };

    private Color RoomColor =>
        Party.Room is RoomState.Offline or RoomState.Outdated ? Color.Warning : Color.Default;

    private string? OpenText =>
        Party.Room switch
        {
            RoomState.Locked => "Open Party",
            RoomState.Offline => "Try Now",
            _ => null,
        };

    // Who Can Play The Chosen Game, Away Players Left Out
    private string? FitText
    {
        get
        {
            if (Lobby?.Games.FirstOrDefault(game => game.Id == Lobby.Game) is not { } game)
            {
                return null;
            }

            if (Waiting)
            {
                return null;
            }

            var playing = Lobby.Players.Count(player => !player.Away);
            return playing >= game.Fewest && Lobby.Players.Length <= game.Most
                ? null
                : $"{game.Title} Needs {game.Fewest} To {game.Most} Players";
        }
    }

    // Too Few Players Here At All, Nothing Wrong Yet
    private bool Waiting =>
        Lobby?.Games.FirstOrDefault(game => game.Id == Lobby.Game) is { } game
        && Lobby.Players.Length < game.Fewest;

    private string StartText =>
        Lobby?.StartsIn is { } seconds ? $"Starting In {Math.Ceiling(seconds)} s"
        : Waiting ? "Waiting For Friends"
        : "Starts When Everyone Is Ready";

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(StateHasChanged);
    }

    private static string? RuleOf(string? id)
    {
        return id switch
        {
            "cursorParty" => "Six Mini Games, Most Points Wins",
            "whosDriving" => "Share One Cursor, Spot The Saboteur",
            _ => null,
        };
    }

    private string TitleOf(string? id)
    {
        return Lobby?.Games.FirstOrDefault(game => game.Id == id)?.Title ?? "-";
    }

    private Task ToggleReadyAsync()
    {
        return Party.SetReadyAsync(!IsReady);
    }

    private Task CopyAsync()
    {
        return Party.Code is { } code
            ? JavaScript.CallAsync("letsPlay.copy", code)
            : Task.CompletedTask;
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        GC.SuppressFinalize(this);
    }
}
