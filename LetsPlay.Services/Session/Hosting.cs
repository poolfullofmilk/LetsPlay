using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class Hosting(Func<SecureChannel, Task> joined)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_retryAfter = TimeSpan.FromSeconds(10);

    private readonly Lock _gate = new();
    private CancellationTokenSource? _room;
    private TaskCompletionSource _wake = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private volatile bool _locked;
    private volatile bool _full;

    public RoomState State { get; private set; }

    // Read Aloud To Friends, Gone While The Room Is Closed
    public string? Code { get; private set; }

    public event Action? Changed;

    public event Action<string, NoticeLevel>? Said;

    public async Task RunAsync(Uri server, CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            // Taken First, So A Change Meanwhile Still Wakes Us
            var wake = _wake.Task;
            if (_locked || _full)
            {
                Set(_locked ? RoomState.Locked : RoomState.Full, null);
                await Task.WhenAny(wake, Task.Delay(Timeout.Infinite, stop));
                continue;
            }

            var room = CancellationTokenSource.CreateLinkedTokenSource(stop);
            lock (_gate)
            {
                _room = room;
            }

            try
            {
                await ServeRoomAsync(server, room.Token);
            }
            catch (OperationCanceledException) when (room.IsCancellationRequested)
            {
                // Locked, Full, Opened Again Or Stopped
            }
            catch (OutdatedException)
            {
                // Only A Newer LetsPlay Opens A Room Again
                s_logger.Warn("Needs A Newer Version");
                Set(RoomState.Outdated, null);
                return;
            }
            catch (Exception exception) when (Peer.IsNetworkFailure(exception))
            {
                s_logger.Warn(
                    $"Failed To Reach The Relay, {exception.GetBaseException().GetType().Name}"
                );
                Set(RoomState.Offline, null);
                await Task.WhenAny(wake, Task.Delay(s_retryAfter, stop));
            }
            finally
            {
                lock (_gate)
                {
                    _room = null;
                }

                room.Dispose();
            }
        }
    }

    public void Lock()
    {
        _locked = true;
        CloseRoom();
    }

    public void Open()
    {
        // Always A Fresh Code, Even If The Room Was Open
        _locked = false;
        CloseRoom();
    }

    public void SetFull(bool full)
    {
        if (_full == full)
        {
            return;
        }

        _full = full;
        CloseRoom();
    }

    private async Task ServeRoomAsync(Uri server, CancellationToken room)
    {
        Set(RoomState.Connecting, null);
        await using var peer = await Peer.HostAsync(server, room);
        var code = PartyCode.Create(peer.Room);
        Set(RoomState.Open, code);
        while (true)
        {
            try
            {
                await peer.WaitForPeerAsync(room);
            }
            catch (RelayClosedException)
            {
                // Half An Hour Passed, A Fresh Code Follows
                return;
            }

            if (!await ProvedAsync(peer, code, room))
            {
                return;
            }
        }
    }

    private async Task<bool> ProvedAsync(Peer peer, string code, CancellationToken room)
    {
        try
        {
            var channel = await peer.VerifyAsync(code, isHost: true, room);
            s_logger.Info("Let A Friend In");
            await joined(channel);
            return true;
        }
        catch (Exception exception)
            when (exception is WrongCodeException or TimeoutException or InvalidDataException)
        {
            // One Guess Per Code, Leaving Mid Proof Counts
            s_logger.Warn(
                exception switch
                {
                    TimeoutException => "Refused A Silent Join",
                    InvalidDataException => "Refused A Join That Left Mid Proof",
                    _ => "Refused A Wrong Code",
                }
            );
            Say("Someone Entered A Wrong Code, Here Is A New One", NoticeLevel.Warning);
            return false;
        }
    }

    private void CloseRoom()
    {
        lock (_gate)
        {
            _room?.Cancel();
        }

        var wake = _wake;
        _wake = new(TaskCreationOptions.RunContinuationsAsynchronously);
        wake.TrySetResult();
    }

    private void Say(string text, NoticeLevel level)
    {
        // What The Person Saw, So A Report Can Be Answered
        s_logger.Info($"Said \"{text}\"");
        Said?.Invoke(text, level);
    }

    private void Set(RoomState state, string? code)
    {
        if (State == state && Code == code)
        {
            return;
        }

        (State, Code) = (state, code);
        Changed?.Invoke();
    }
}
