namespace LetsPlay.Data.ViewModels.Party;

public sealed record GameView(
    string Id,
    string Title,
    int Fewest,
    ChoiceView[] Lengths,
    ChoiceView[] Maps
);
