using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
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

    [Inject]
    public required IDialogService DialogService { get; set; }

    private bool _surprises = UserSettings.Load().Surprises;

    private LobbyView? Lobby => Party.Lobby;

    private GameView? Game => Lobby?.Games.FirstOrDefault(game => game.Id == Lobby.Game);

    // What The Picked Game Offers, Named By The Page
    private ChoiceView[] Lengths => Game?.Lengths ?? [];

    private ChoiceView[] Maps => Game?.Maps ?? [];

    private bool Locked => Party.Room == RoomState.Locked;

    private bool IsReady =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == Lobby.You)?.Ready == true;

    private bool BotPlays => Lobby?.Players.Any(player => player.Bot) == true;

    private string HostName =>
        Lobby?.Players.FirstOrDefault(player => player.Slot == 0)?.Name ?? "-";

    // Only While No Code Shows, Offline Has Its Own Row
    private string RoomText =>
        Party.Room == RoomState.Outdated ? "Update to let friends join" : "Getting a code";

    private Color RoomColor => Party.Room == RoomState.Outdated ? Color.Warning : Color.Default;

    // Players Still Needed, Away Players Left Out
    private int Missing =>
        Lobby is { } lobby && Game is { } game
            ? Math.Max(0, game.Fewest - lobby.Players.Count(player => !player.Away))
            : 0;

    private string ReadyText =>
        Missing > 0 ? $"Need {Missing} More {(Missing == 1 ? "Player" : "Players")}"
        : IsReady ? "Not Ready"
        : "Ready";

    private string ReadyIcon =>
        Missing > 0 ? Icons.Material.Rounded.GroupAdd
        : IsReady ? Icons.Material.Rounded.Close
        : Icons.Material.Rounded.Check;

    // Above The Code, So Nothing Below Moves
    private string Caption =>
        Lobby?.StartsIn is { } seconds ? $"Starting in {Math.Ceiling(seconds)}s"
        : Party.IsHost ? "Party Code"
        : "Hosted by";

    // The Board Picked, Else The Game
    private string Picture =>
        $"Guide/{(Maps.Length > 0 ? Lobby!.Map : Lobby?.Game ?? "cursorParty")}.webp";

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(StateHasChanged);
    }

    private static string AboutOf(string id)
    {
        return id switch
        {
            "cursorParty" => "Mini games only, no board",
            "treasureTrail" => "Mini games and a treasure board",
            _ => "",
        };
    }

    private string LengthOf(string? id)
    {
        return Lengths.FirstOrDefault(length => length.Id == id)?.Title ?? "-";
    }

    private string MapOf(string? id)
    {
        return Maps.FirstOrDefault(map => map.Id == id)?.Title ?? "-";
    }

    private string TitleOf(string? id)
    {
        return Lobby?.Games.FirstOrDefault(game => game.Id == id)?.Title ?? "-";
    }

    private Task ToggleReadyAsync()
    {
        return Party.SetReadyAsync(!IsReady);
    }

    private Task SwitchSurprisesAsync(bool on)
    {
        _surprises = on;
        (UserSettings.Load() with { Surprises = on }).Save();
        return Party.SetSurprisesAsync(on);
    }

    private async Task PickGamesAsync()
    {
        await DialogService.ShowAsync<GamesDialog>(
            (string?)null,
            new DialogOptions { MaxWidth = MaxWidth.Medium, FullWidth = true }
        );
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        GC.SuppressFinalize(this);
    }
}
