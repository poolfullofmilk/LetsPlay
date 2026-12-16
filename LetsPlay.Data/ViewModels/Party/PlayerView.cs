namespace LetsPlay.Data.ViewModels.Party;

public sealed record PlayerView(
    int Slot,
    string Name,
    bool Bot,
    int Shape,
    int Colour,
    int Hat,
    int Trail,
    bool Ready,
    bool Away,
    bool Watching,
    bool Reconnecting,
    int? Ping,
    string? Route
);
