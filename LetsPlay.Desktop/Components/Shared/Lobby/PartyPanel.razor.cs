using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PartyPanel
{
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
        : "Hosted by";

    internal static string PictureOf(LobbyView? lobby)
    {
        var picked = lobby?.Picked is { Maps.Length: > 0 } ? lobby.Map : lobby?.Game;
        return $"Guide/{picked ?? "cursorParty"}.webp";
    }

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

    private Task SwitchSurprisesAsync(bool on)
    {
        _surprises = on;
        UserSettings.Update(settings => settings with { Surprises = on });
        return Party.SetSurprisesAsync(on);
    }
}
