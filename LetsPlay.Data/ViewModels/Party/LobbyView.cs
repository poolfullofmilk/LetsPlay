namespace LetsPlay.Data.ViewModels.Party;

public sealed record LobbyView(
    string Phase,
    string Game,
    bool Long,
    int You,
    PlayerView[] Players,
    GameView[] Games,
    double? StartsIn,
    string[] Shapes,
    string[] Colours
);
