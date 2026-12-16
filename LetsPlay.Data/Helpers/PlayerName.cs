using System.Globalization;

namespace LetsPlay.Data.Helpers;

public static class PlayerName
{
    public const int MostLetters = 16;

    public static string Default => Clean(Environment.UserName) ?? "Player";

    public static string? Clean(string? typed)
    {
        var letters = string.Concat((typed ?? "").Where(IsShown));
        var words = letters.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        var name = string.Concat(string.Join(' ', words).EnumerateRunes().Take(MostLetters))
            .TrimEnd();
        return name.Length == 0 ? null : char.ToUpperInvariant(name[0]) + name[1..];
    }

    // Format covers the direction marks, which would turn the text around a name the other way
    private static bool IsShown(char letter) =>
        char.IsWhiteSpace(letter)
        || (
            !char.IsControl(letter)
            && CharUnicodeInfo.GetUnicodeCategory(letter) != UnicodeCategory.Format
        );
}
