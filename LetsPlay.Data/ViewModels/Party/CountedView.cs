namespace LetsPlay.Data.ViewModels.Party;

// One Finished Game, A Whole Party When Game Is Empty
public sealed record CountedView(string Game, CountedRow[] Rows);

public sealed record CountedRow(string Name, bool Won, string Result, double? Score);
