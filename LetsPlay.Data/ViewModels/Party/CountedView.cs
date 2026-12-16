namespace LetsPlay.Data.ViewModels.Party;

public sealed record CountedView(string Game, CountedRow[] Rows)
{
    public bool IsWholeParty => Game.Length == 0;
}

public sealed record CountedRow(string Name, bool Won, string Result, double? Score);
