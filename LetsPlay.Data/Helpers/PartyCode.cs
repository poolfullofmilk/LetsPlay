using System.Globalization;
using System.Security.Cryptography;

namespace LetsPlay.Data.Helpers;

public static class PartyCode
{
    private const int SecretDigits = 6;
    private const int FewestRoomDigits = 3;

    public static string Create(string room) =>
        room
        + RandomNumberGenerator
            .GetInt32(0, 1_000_000)
            .ToString($"D{SecretDigits}", CultureInfo.InvariantCulture);

    public static string Format(string code) =>
        string.Join(' ', code.Chunk(3).Select(part => new string(part)));

    public static string? RoomOf(string? typed)
    {
        var digits = Digits(typed);
        return digits.Length >= FewestRoomDigits + SecretDigits ? digits[..^SecretDigits] : null;
    }

    public static string Digits(string? typed) =>
        string.Concat((typed ?? "").Where(char.IsAsciiDigit));
}
