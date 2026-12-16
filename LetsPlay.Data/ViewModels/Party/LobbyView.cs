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
    string[] Hats,
    string[] Trails
);
