using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using LetsPlay.Data.ViewModels.Party;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class FriendLink(int id, SecureChannel channel, bool isHost, Uri server)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    // A Waiting Link Expires After A Minute
    private static readonly TimeSpan s_firstLimit = TimeSpan.FromSeconds(75);

    // Quick Tries While A Friend May Be Back, Slower After
    private static readonly TimeSpan s_quickTries = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan s_retrySoon = TimeSpan.FromSeconds(2);
    private static readonly TimeSpan s_retryLater = TimeSpan.FromSeconds(10);

    private readonly CancellationTokenSource _stop = new();
    private Peer? _peer;

    // The Page's Number For This Friend, 0 Is The Host
    public int Id { get; } = id;

    // Each Pairing Brings Fresh TURN Credentials For The Page
    public required Func<FriendLink, IceServer[], Task> Linked { get; init; }

    public required Func<FriendLink, JsonElement, Task> Received { get; init; }

    public async Task<string> RunAsync()
    {
        var stop = _stop.Token;
        var lostAt = Stopwatch.GetTimestamp();
        var everLinked = false;
        try
        {
            while (!stop.IsCancellationRequested)
            {
                Peer peer;
                IceServer[] ice;
                try
                {
                    (peer, ice) = await Peer.LinkAsync(server, channel, isHost, stop);
                }
                // A Relay That Starts Refusing This Version Mid Party Is Tried Again Like A Lost Network: The Game Runs On WebRTC
                catch (Exception exception)
                    when ((Peer.IsNetworkFailure(exception) || exception is OutdatedException)
                        && !stop.IsCancellationRequested
                    )
                {
                    s_logger.Debug($"Failed To Link, {exception.GetType().Name}");
                    var lost = Stopwatch.GetElapsedTime(lostAt);
                    if (!everLinked && lost > s_firstLimit)
                    {
                        return "unlinked";
                    }

                    await PauseAsync(lost < s_quickTries ? s_retrySoon : s_retryLater, stop);
                    continue;
                }

                if (!everLinked)
                {
                    s_logger.Info("Linked A Friend");
                }

                everLinked = true;
                _peer = peer;
                try
                {
                    // The Page Has Its Paths Before The First Signal Arrives
                    await Linked(this, ice);
                    while (true)
                    {
                        var message = await peer.ReceiveAsync(stop);
                        if (KindOf(message) == "bye")
                        {
                            return "bye";
                        }

                        await Received(this, message);
                    }
                }
                catch (Exception exception)
                    when (Peer.IsNetworkFailure(exception) || exception is CryptographicException)
                {
                    // The Relay Restarting Or The Internet, Linked Again Below
                    s_logger.Debug($"Lost A Link, {exception.GetType().Name}");
                }
                finally
                {
                    _peer = null;
                    await peer.DisposeAsync();
                }

                lostAt = Stopwatch.GetTimestamp();
                await PauseAsync(s_retrySoon, stop);
            }

            return "stopped";
        }
        catch (OperationCanceledException) when (stop.IsCancellationRequested)
        {
            // Stopped Mid Wait, Which Is No Failure
            return "stopped";
        }
        finally
        {
            channel.Dispose();
            _stop.Dispose();
        }
    }

    public async Task SendAsync(object message)
    {
        // Between Links Nothing Goes, The Next Link Starts Afresh
        if (_peer is not { } peer)
        {
            return;
        }

        try
        {
            await peer.SendAsync(message);
        }
        catch (Exception exception)
            when (Peer.IsNetworkFailure(exception)
                || exception is ObjectDisposedException or InvalidOperationException
            )
        {
            s_logger.Debug($"Failed To Send, {exception.GetType().Name}");
        }
    }

    public async Task StopAsync()
    {
        // Goodbye Over The Link If It Is Up, Then Done
        if (_peer is { } peer)
        {
            await peer.TellQuietlyAsync(new { kind = "bye" });
        }

        try
        {
            await _stop.CancelAsync();
        }
        catch (ObjectDisposedException)
        {
            // Already Ended On Its Own
        }
    }

    public static string? KindOf(JsonElement message)
    {
        return
            message.ValueKind == JsonValueKind.Object
            && message.TryGetProperty("kind", out var kind)
            && kind.ValueKind == JsonValueKind.String
            ? kind.GetString()
            : null;
    }

    private static async Task PauseAsync(TimeSpan pause, CancellationToken stop)
    {
        await Task.Delay(pause, stop).ContinueWith(_ => { }, TaskScheduler.Default);
    }
}
