namespace LetsPlay.Data.ViewModels.Party;

public sealed record PlayerView(
    int Slot,
    string Name,
    string Colour,
    string Shape,
    bool Ready,
    bool Away,
    bool Watching,
    bool Reconnecting,
    int? Ping,
    string? Route
);
