using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Desktop.Components.Shared.Common;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PartyPanel
{
    private MudMenu? _menu;
    private bool _surprises = UserSettings.Load().Surprises;

    [Inject]
    public required IDialogService DialogService { get; set; }

    private LobbyView? Lobby => Party.Lobby;

    private GameView? Game => Lobby?.Picked;

    private ChoiceView[] Lengths => Game?.Lengths ?? [];

    private ChoiceView[] Maps => Game?.Maps ?? [];

    private bool IsLocked => Party.Room == RoomState.Locked;

    private bool IsReady => Lobby?.Me is { Ready: true };

    private bool BotPlays => Lobby?.Players.Any(player => player.Bot) == true;

    private bool HasNoBotSeat => !BotPlays && Lobby?.Players.Length == Party.MostPlayers;

    private int Missing =>
        Math.Max(0, (Game?.Fewest ?? 0) - (Lobby?.Players.Count(player => !player.Away) ?? 0));

    private (string Text, string Icon) Ready =>
        Missing switch
        {
            1 => ("Need 1 More Player", Icons.Material.Rounded.GroupAdd),
            > 1 => ($"Need {Missing} More Players", Icons.Material.Rounded.GroupAdd),
            _ when IsReady => ("Not Ready", Icons.Material.Rounded.Close),
            _ => ("Ready", Icons.Material.Rounded.Check),
        };

    private string Caption =>
        Lobby?.StartsIn is { } seconds ? $"Starting in {Math.Ceiling(seconds)}s"
        : Party.IsHost ? "Party Code"
        : "Hosted By";

    internal static string BackdropOf(LobbyView? lobby) =>
        lobby?.Picked is { Maps.Length: > 0 } ? PictureOf(lobby) : "Guide/garden.webp";

    private static string PictureOf(LobbyView lobby) =>
        $"Guide/{(lobby.Picked is { Maps.Length: > 0 } ? lobby.Map : lobby.Game)}.webp";

    private static string AboutOf(string id) =>
        id switch
        {
            "cursorParty" => "Only mini games",
            "treasureTrail" => "Mini games and a treasure board",
            _ => "",
        };

    private static string TitleIn(ChoiceView[] choices, string? id) =>
        choices.FirstOrDefault(choice => choice.Id == id)?.Title ?? "-";

    private string TitleOf(string? id) =>
        Lobby?.Games.FirstOrDefault(game => game.Id == id)?.Title ?? "-";

    private static string OnOrOff(bool on) => on ? "On" : "Off";

    private Task SwitchSurprisesAsync()
    {
        _surprises = !_surprises;
        UserSettings.Update(settings => settings with { Surprises = _surprises });
        return Party.SetSurprisesAsync(_surprises);
    }

    private async Task PickGamesAsync()
    {
        await _menu!.CloseMenuAsync();
        await DialogService.OpenAsync<GamesDialog>(MaxWidth.Medium);
    }
}
