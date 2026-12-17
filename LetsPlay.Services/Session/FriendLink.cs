using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using LetsPlay.Data.ViewModels.Party;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class FriendLink(int id, SecureChannel channel, bool isHost, Uri server)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_firstLimit = TimeSpan.FromSeconds(75);
    private static readonly TimeSpan s_quickTries = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan s_retrySoon = TimeSpan.FromSeconds(2);
    private static readonly TimeSpan s_retryLater = TimeSpan.FromSeconds(10);

    private readonly CancellationTokenSource _stop = new();
    private Peer? _peer;

    public int Id { get; } = id;

    public required Func<FriendLink, IceServer[], Task> Linked { get; init; }

    public required Func<FriendLink, JsonElement, Task> Received { get; init; }

    public static string? KindOf(JsonElement message) =>
        message.ValueKind == JsonValueKind.Object
        && message.TryGetProperty("kind", out var kind)
        && kind.ValueKind == JsonValueKind.String
            ? kind.GetString()
            : null;

    public async Task<string> RunAsync()
    {
        var stop = _stop.Token;
        var lostAt = Stopwatch.GetTimestamp();
        var everLinked = false;
        try
        {
            while (!stop.IsCancellationRequested)
            {
                try
                {
                    var (peer, ice) = await Peer.LinkAsync(server, channel, isHost, stop);
                    await using (_peer = peer)
                    {
                        if (!everLinked)
                        {
                            s_logger.Info("Linked A Friend");
                        }

                        everLinked = true;
                        await TalkAsync(peer, ice, stop);
                        return "bye";
                    }
                }
                // Outdated too: a relay that starts refusing this version mid party is only a lost network, the game runs on WebRTC
                catch (Exception exception)
                    when (!stop.IsCancellationRequested
                        && (
                            Peer.IsNetworkFailure(exception)
                            || exception is OutdatedException or CryptographicException
                        )
                    )
                {
                    s_logger.Debug($"Lost A Link, {exception.GetType().Name}");
                }

                if (_peer is not null)
                {
                    _peer = null;
                    lostAt = Stopwatch.GetTimestamp();
                }

                var lost = Stopwatch.GetElapsedTime(lostAt);
                if (!everLinked && lost > s_firstLimit)
                {
                    return "unlinked";
                }

                await Task.Delay(lost < s_quickTries ? s_retrySoon : s_retryLater, stop);
            }

            return "stopped";
        }
        catch (Exception) when (stop.IsCancellationRequested)
        {
            return "stopped";
        }
        finally
        {
            _peer = null;
            channel.Dispose();
            _stop.Dispose();
        }
    }

    public async Task SendAsync(object message, CancellationToken limit = default)
    {
        if (_peer is { } peer)
        {
            await peer.TrySendAsync(message, limit);
        }
    }

    public async Task StopAsync(bool saysBye = true)
    {
        if (saysBye)
        {
            using var limit = new CancellationTokenSource(Peer.GoodbyeLimit);
            await SendAsync(new { kind = "bye" }, limit.Token);
        }

        try
        {
            await _stop.CancelAsync();
        }
        catch (ObjectDisposedException) { }
    }

    private async Task TalkAsync(Peer peer, IceServer[] ice, CancellationToken stop)
    {
        await Linked(this, ice);
        while (await peer.ReceiveAsync(stop) is var message && KindOf(message) != "bye")
        {
            await Received(this, message);
        }
    }
}
