using System.Diagnostics;
using System.Globalization;

namespace LetsPlay.Data.Helpers;

public static class PlayerName
{
    // Short Enough To Sit Under A Runner
    public const int MostLetters = 16;

    static PlayerName()
    {
        Debug.Assert(SelfTestPasses());
    }

    // Your Windows Name Until You Pick One
    public static string Default => Clean(Environment.UserName) ?? "Player";

    public static string? Clean(string? typed)
    {
        // No Control Or Direction Marks, One Space Between Words
        var letters = (typed ?? "").Where(letter =>
            char.IsWhiteSpace(letter)
            || (
                !char.IsControl(letter)
                && CharUnicodeInfo.GetUnicodeCategory(letter) != UnicodeCategory.Format
            )
        );
        var words = new string([.. letters]).Split(
            (char[]?)null,
            StringSplitOptions.RemoveEmptyEntries
        );
        var name = string.Join(' ', words);
        if (name.EnumerateRunes().Count() > MostLetters)
        {
            // Cut By Code Points, Never Inside An Emoji
            name = string.Concat(name.EnumerateRunes().Take(MostLetters)).TrimEnd();
        }

        return name.Length == 0 ? null : char.ToUpperInvariant(name[0]) + name[1..];
    }

    private static bool SelfTestPasses()
    {
        return Clean("  sam   the\tman ") == "Sam the man"
            && Clean("‮evil\u0007") == "Evil"
            && Clean("   ") is null
            && Clean(null) is null
            && Clean(new string('a', 40))?.Length == MostLetters
            && Clean("a" + string.Concat(Enumerable.Repeat("😀", 20)))?.Length == 1 + 15 * 2;
    }
}
