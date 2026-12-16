namespace LetsPlay.Data.ViewModels.Party;

public sealed record LobbyView(
    string Phase,
    string Game,
    string Length,
    string Map,
    int You,
    PlayerView[] Players,
    GameView[] Games,
    double? StartsIn,
    string[] Shapes,
    string[] Colours,
    string[] Hats
)
{
    public bool InGame => Phase == "game";

    public PlayerView? Me => Players.FirstOrDefault(player => player.Slot == You);

    public PlayerView? Host => Players.FirstOrDefault(player => player.Slot == 0);

    public string NameColor(PlayerView? player) =>
        player is null ? "" : $"color:color-mix(in srgb, {Colours[player.Colour]} 80%, white)";

    public GameView? Picked => Games.FirstOrDefault(game => game.Id == Game);
}
