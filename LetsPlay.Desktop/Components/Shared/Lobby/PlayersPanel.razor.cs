using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Lobby;

public partial class PlayersPanel
{
    public const int MostPlayers = 10;

    private bool _picking;

    [Inject]
    public required Party Party { get; set; }

    [Parameter]
    public LobbyView? Lobby { get; set; }

    private static string FaceOf(PlayerView player) =>
        $"{player.Shape},{player.Colour},{player.Hat}";

    private static (string Text, Color Color) StateOf(PlayerView player) =>
        player switch
        {
            { Reconnecting: true } => ("Reconnecting", Color.Warning),
            { Away: true } => ("Away", Color.Warning),
            { Watching: true } => ("Watching", Color.Info),
            { Ready: true } => ("Ready", Color.Success),
            _ => ("Not Ready", Color.Default),
        };

    private static string AboutOf(PlayerView player, LobbyView lobby)
    {
        string?[] parts =
        [
            player.Slot == lobby.You ? "You" : null,
            player.Slot == 0 ? "Host" : null,
            player.Route,
            player.Ping is { } ping ? $"{ping}ms" : null,
        ];
        return string.Join(", ", parts.Where(part => part is not null));
    }

    private void TogglePicking() => _picking = !_picking;

    private (string Title, Choice[] Choices)[] ChoicesOf(PlayerView me, LobbyView lobby) =>
        [
            (
                "Shape",
                [
                    .. lobby.Shapes.Select(
                        (_, index) =>
                            ClaimOf(
                                "Shape",
                                me,
                                me with
                                {
                                    Shape = index,
                                    Hat = 0,
                                },
                                lobby.Players.FirstOrDefault(player => player.Shape == index),
                                () => Party.ChooseLookAsync(index, null)
                            )
                    ),
                ]
            ),
            (
                "Color",
                [
                    .. lobby.Colours.Select(
                        (_, index) =>
                            ClaimOf(
                                "Color",
                                me,
                                me with
                                {
                                    Colour = index,
                                    Hat = 0,
                                },
                                lobby.Players.FirstOrDefault(player => player.Colour == index),
                                () => Party.ChooseLookAsync(null, index)
                            )
                    ),
                ]
            ),
            (
                "Hat",
                [
                    .. lobby.Hats.Select(
                        (hat, index) =>
                            new Choice(
                                hat,
                                FaceOf(me with { Hat = index }),
                                me.Hat == index,
                                null,
                                () => WearHatAsync(index)
                            )
                    ),
                ]
            ),
        ];

    private static Choice ClaimOf(
        string what,
        PlayerView me,
        PlayerView shown,
        PlayerView? holder,
        Func<Task> take
    )
    {
        var rival = holder == me ? null : holder?.Name;
        return new(
            rival is not null ? $"Taken by {rival}"
                : holder == me ? $"Your {what}"
                : $"Take This {what}",
            FaceOf(shown),
            holder == me,
            rival,
            take
        );
    }

    private Task WearHatAsync(int hat)
    {
        UserSettings.Update(settings => settings with { Hat = hat });
        return Party.ChooseLookAsync(null, null, hat);
    }

    private sealed record Choice(
        string Text,
        string Look,
        bool Picked,
        string? Holder,
        Func<Task> TakeAsync
    );
}
