using System.Net.Http;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Storage;
using LetsShared.Desktop;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class Likes
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly string s_filePath = Path.Combine(AppInfo.DataDirectory, "likes.json");
    private static readonly HttpClient s_client = new()
    {
        Timeout = TimeSpan.FromSeconds(10),
        MaxResponseContentBufferSize = 64 * 1024,
    };

    private readonly SemaphoreSlim _turn = new(1, 1);
    private Kept _kept = JsonFile.Load(s_filePath, new Kept());
    private int _asked;
    private bool _failing;

    public event Action? Changed;

    public Dictionary<string, bool> Mine => _kept.Mine ?? [];

    public Dictionary<string, int[]> Totals => Counted(_kept.Others, Mine, 1);

    public void Press(string game, bool liked)
    {
        Keep(kept =>
        {
            var mine = new Dictionary<string, bool>(kept.Mine ?? []);
            if (!mine.Remove(game, out var before) || before != liked)
            {
                mine[game] = liked;
            }

            return kept with
            {
                Voter = kept.Voter ?? NewVoter(),
                Mine = mine,
            };
        });
        Ask();
    }

    public void Ask()
    {
        if (AppInfo.SandboxRoot is null || UserSettings.Load().Server is not null)
        {
            _ = Task.Run(AskAsync);
        }
    }

    private async Task AskAsync()
    {
        var asked = Interlocked.Increment(ref _asked);
        await _turn.WaitAsync();
        try
        {
            if (asked != _asked)
            {
                return;
            }

            var sent = _kept;
            using var request = RequestFor(sent);
            using var response = await s_client.SendAsync(request);
            response.EnsureSuccessStatusCode();
            var totals = await response.Content.ReadFromJsonAsync<Dictionary<string, int[]>>();
            Keep(kept => kept with { Others = Counted(totals, sent.Mine, -1) });
            _failing = false;
        }
        catch (Exception exception)
        {
            if (!_failing)
            {
                s_logger.Warn($"Failed To Share The Likes: Error={exception.GetType().Name}");
            }

            _failing = true;
        }
        finally
        {
            _turn.Release();
        }
    }

    private static string NewVoter()
    {
        var secret = $"LetsPlay Likes|{UserSettings.Load().InstallId}";
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(secret)));
    }

    private static HttpRequestMessage RequestFor(Kept kept)
    {
        var server = UserSettings.Load().ServerUri;
        var address = $"http{Peer.AddressOf(server, "likes")["ws".Length..]}";
        return kept.Mine is null
            ? new(HttpMethod.Get, address)
            : new(HttpMethod.Put, address)
            {
                Headers = { { "Voter", kept.Voter } },
                Content = JsonContent.Create(kept.Mine),
            };
    }

    private void Keep(Func<Kept, Kept> change)
    {
        JsonFile.Update(s_filePath, new Kept(), kept => _kept = change(kept));
        Changed?.Invoke();
    }

    private static Dictionary<string, int[]> Counted(
        Dictionary<string, int[]>? totals,
        Dictionary<string, bool>? votes,
        int by
    )
    {
        var counted = (totals ?? [])
            .Where(total => total.Value is [>= 0, >= 0])
            .ToDictionary(total => total.Key, total => total.Value.ToArray());
        foreach (var (game, liked) in votes ?? [])
        {
            var total = counted.GetValueOrDefault(game) ?? [0, 0];
            var place = liked ? 0 : 1;
            total[place] = Math.Max(0, total[place] + by);
            counted[game] = total;
        }

        return counted;
    }

    private sealed record Kept(
        string? Voter = null,
        Dictionary<string, bool>? Mine = null,
        Dictionary<string, int[]>? Others = null
    );
}
