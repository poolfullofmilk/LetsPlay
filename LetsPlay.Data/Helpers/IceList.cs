using System.Text.Json;
using System.Text.RegularExpressions;
using LetsPlay.Data.ViewModels.Party;

namespace LetsPlay.Data.Helpers;

public static partial class IceList
{
    private const int MostTurnServers = 1;
    private const int MostTurnUrls = 8;
    private const int LongestSecret = 256;

    private static readonly string[] s_stun =
    [
        "stun:stun.cloudflare.com:3478",
        "stun:stun.l.google.com:19302",
    ];

    public static string For(IEnumerable<IceServer> fromRelay, bool relayOnly)
    {
        var turn = fromRelay
            .Where(server => IsSecret(server.Username) && IsSecret(server.Credential))
            .Select(server => new
            {
                urls = server
                    .Urls.Where(url => TurnUrl().IsMatch(url))
                    .Take(MostTurnUrls)
                    .ToArray(),
                username = server.Username,
                credential = server.Credential,
            })
            .Where(server => server.urls.Length > 0)
            .Take(MostTurnServers);
        return JsonSerializer.Serialize(
            new
            {
                iceServers = new object[] { new { urls = s_stun } }.Concat(turn),
                iceTransportPolicy = relayOnly ? "relay" : "all",
            }
        );
    }

    private static bool IsSecret(string? text) => text is { Length: > 0 and <= LongestSecret };

    // Cloudflare alone, never widened: the relay picks the server a link may run through
    [GeneratedRegex(
        @"^turns?:turn\.cloudflare\.com:(3478|5349|443|80)(\?transport=(udp|tcp))?$",
        RegexOptions.CultureInvariant
    )]
    private static partial Regex TurnUrl();
}
