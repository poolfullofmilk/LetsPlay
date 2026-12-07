using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PartyPanel : IDisposable
{
    // About A Minute A Mini Game, Choosing And Results Included
    private static readonly (bool Long, string Label, string About)[] s_lengths =
    [
        (false, "Short", "About 6 min"),
        (true, "Long", "About 12 min"),
    ];

    [Inject]
    public required Party Party { get; set; }

    private LobbyView? Lobby => Party.Lobby;

    private bool IsReady =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == Lobby.You)?.Ready == true;

    private string HostName =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == 0)?.Name ?? "-";

    private string RoomText =>
        Party.Room switch
        {
            RoomState.Connecting => "Getting a code",
            RoomState.Open => "Friends join with the code at the top",
            RoomState.Offline => "Cannot reach the server, trying again",
            RoomState.Locked => "Locked, nobody new can join",
            RoomState.Full => "Party full",
            RoomState.Outdated => "Update to let friends join",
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
            if (playing >= game.Fewest && Lobby.Players.Length <= game.Most)
            {
                return null;
            }

            // Enough Are Listed, So Say Why They Do Not Count
            var away = Lobby.Players.Length - playing;
            var why = away switch
            {
                0 => "",
                1 => ", 1 is away",
                _ => $", {away} are away",
            };
            return $"{game.Title} needs {game.Fewest} to {game.Most} players{why}";
        }
    }

    // Too Few Players Here At All, Nothing Wrong Yet
    private bool Waiting =>
        Lobby?.Games.FirstOrDefault(game => game.Id == Lobby.Game) is { } game
        && Lobby.Players.Length < game.Fewest;

    private string StartText =>
        Lobby?.StartsIn is { } seconds ? $"Starting in {Math.Ceiling(seconds)} s"
        : Waiting ? WaitingText
        : "Starts when everyone is ready";

    // How Many More, So Two Friends Ready For A Game Of Three Know Why Nothing Starts
    private string WaitingText
    {
        get
        {
            var game = Lobby!.Games.First(game => game.Id == Lobby.Game);
            var missing = game.Fewest - Lobby.Players.Length;
            return $"{game.Title} needs {missing} more {(missing == 1 ? "player" : "players")}";
        }
    }

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(StateHasChanged);
    }

    // Only Cursor Party Has A Length
    private bool HasLength => Lobby?.Game == "cursorParty";

    private string? Rule =>
        Lobby?.Game switch
        {
            "cursorParty" when Lobby.Long => "12 of 16 mini games, most points wins",
            "cursorParty" => "6 of 16 mini games, most points wins",
            "whosDriving" => "Share one cursor, spot the saboteur",
            _ => null,
        };

    private static string LengthOf(bool isLong)
    {
        return s_lengths.First(length => length.Long == isLong).Label;
    }

    private string TitleOf(string? id)
    {
        return Lobby?.Games.FirstOrDefault(game => game.Id == id)?.Title ?? "-";
    }

    private Task ToggleReadyAsync()
    {
        return Party.SetReadyAsync(!IsReady);
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        GC.SuppressFinalize(this);
    }
}
