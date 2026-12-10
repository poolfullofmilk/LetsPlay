namespace LetsPlay.Data.ViewModels.Party;

public sealed record GameView(
    string Id,
    string Title,
    int Fewest,
    int Most,
    ChoiceView[] Lengths,
    ChoiceView[] Maps
);
