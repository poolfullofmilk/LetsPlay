namespace LetsPlay.Data.ViewModels.Party;

public sealed record LobbyView(
    string Phase,
    string Game,
    int You,
    PlayerView[] Players,
    GameView[] Games,
    double? StartsIn
);
