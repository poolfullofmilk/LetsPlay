using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using LetsPlay.Data.ViewModels.Party;

namespace LetsPlay.Data.Helpers;

public static partial class IceList
{
    // STUN Is Fixed Here, Only TURN Comes From The Relay
    private static readonly string[] s_stun =
    [
        "stun:stun.cloudflare.com:3478",
        "stun:stun.l.google.com:19302",
    ];

    // A Handful Of Cloudflare's Own, Never Another Host
    private const int MostTurnUrls = 8;

    static IceList()
    {
        Debug.Assert(SelfTestPasses());
    }

    public static string For(IEnumerable<IceServer> fromRelay, bool relayOnly)
    {
        // The Page's RTCConfiguration, As JSON
        var turn = fromRelay
            .Where(server =>
                server.Username is { Length: > 0 and <= 256 }
                && server.Credential is { Length: > 0 and <= 256 }
            )
            .Select(server => server with { Urls = [.. server.Urls.Where(IsTurnUrl)] })
            .Where(server => server.Urls.Length > 0)
            .Take(2)
            .ToList();
        var urls = 0;
        var servers = new List<object> { new { urls = s_stun } };
        foreach (var server in turn)
        {
            var kept = server.Urls.Take(MostTurnUrls - urls).ToArray();
            urls += kept.Length;
            if (kept.Length > 0)
            {
                servers.Add(
                    new
                    {
                        urls = kept,
                        username = server.Username,
                        credential = server.Credential,
                    }
                );
            }
        }

        return JsonSerializer.Serialize(
            new { iceServers = servers, iceTransportPolicy = relayOnly ? "relay" : "all" }
        );
    }

    public static bool IsTurnUrl(string url)
    {
        return TurnUrl().IsMatch(url);
    }

    // Cloudflare's Host On Its Four Ports, UDP Or TCP
    [GeneratedRegex(
        @"^turns?:turn\.cloudflare\.com:(3478|5349|443|80)(\?transport=(udp|tcp))?$",
        RegexOptions.CultureInvariant
    )]
    private static partial Regex TurnUrl();

    private static bool SelfTestPasses()
    {
        IceServer[] relayed =
        [
            new(
                [
                    "turn:turn.cloudflare.com:3478?transport=udp",
                    "turns:turn.cloudflare.com:443?transport=tcp",
                    "turn:evil.example.com:3478",
                    "turn:turn.cloudflare.com:53?transport=udp",
                    "stun:stun.cloudflare.com:3478",
                    "turn:turn.cloudflare.com.evil.com:443",
                ],
                "user",
                "secret"
            ),
            new(["turn:turn.cloudflare.com:80?transport=tcp"], "", "secret"),
        ];
        var json = For(relayed, false);
        return json.Contains("stun:stun.l.google.com:19302", StringComparison.Ordinal)
            && json.Contains(
                "turn:turn.cloudflare.com:3478?transport=udp",
                StringComparison.Ordinal
            )
            && json.Contains(
                "turns:turn.cloudflare.com:443?transport=tcp",
                StringComparison.Ordinal
            )
            && !json.Contains("evil", StringComparison.Ordinal)
            && !json.Contains(":53?", StringComparison.Ordinal)
            && !json.Contains(":80", StringComparison.Ordinal)
            && json.Contains("\"all\"", StringComparison.Ordinal)
            && For([], true).Contains("\"relay\"", StringComparison.Ordinal);
    }
}
