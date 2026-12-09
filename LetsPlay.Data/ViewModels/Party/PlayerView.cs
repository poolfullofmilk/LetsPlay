namespace LetsPlay.Data.ViewModels.Party;

public sealed record PlayerView(
    int Slot,
    string Name,
    int Shape,
    int Colour,
    bool Ready,
    bool Away,
    bool Watching,
    bool Reconnecting,
    int? Ping,
    string? Route
);
