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
    private RoomState _served = RoomState.Connecting;
    private volatile bool _locked;
    private volatile bool _full;

    // A Served Room Says Who It Lets In, The Code Stays Either Way
    public RoomState State =>
        _served != RoomState.Open ? _served
        : _locked ? RoomState.Locked
        : _full ? RoomState.Full
        : RoomState.Open;

    // Read Aloud To Friends, Gone Only While No Room Is Served
    public string? Code { get; private set; }

    public event Action? Changed;

    public event Action<string, NoticeLevel>? Said;

    public async Task RunAsync(Uri server, CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            // Taken First, So A Try Now Meanwhile Still Wakes Us
            var wake = _wake.Task;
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
                // A New Code Or Stopped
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
            catch (Exception exception) when (!stop.IsCancellationRequested)
            {
                // Anything Else Shows Offline And Tries Again, The Loop Never Dies Unseen
                s_logger.Error(exception, "Failed To Host");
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

    public void Lock(bool locked)
    {
        // The Door Shuts, The Code Stays For Opening Again
        _locked = locked;
        Changed?.Invoke();
    }

    public void NewCode()
    {
        // A Fresh Room, Or Right Away When Offline
        lock (_gate)
        {
            _room?.Cancel();
        }

        var wake = _wake;
        _wake = new(TaskCreationOptions.RunContinuationsAsynchronously);
        wake.TrySetResult();
    }

    public void SetFull(bool full)
    {
        if (_full == full)
        {
            return;
        }

        _full = full;
        Changed?.Invoke();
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

                // Locked Or Full, Told At The Door Before Any Proof
                if (_locked || _full)
                {
                    s_logger.Info(
                        _locked ? "Turned Away A Join, Locked" : "Turned Away A Join, Full"
                    );
                    await peer.RefuseAsync(_locked ? Peer.Locked : Peer.Full, room);
                    continue;
                }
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
            var wrong = exception is WrongCodeException;
            s_logger.Warn(
                exception switch
                {
                    TimeoutException => "Refused A Silent Join",
                    InvalidDataException => "Refused A Join That Left Mid Proof",
                    _ => "Refused A Wrong Code",
                }
            );
            Say(
                wrong
                    ? "Someone entered a wrong code, here is a new one"
                    : "A join did not finish, here is a new code",
                NoticeLevel.Warning
            );
            return false;
        }
    }

    private void Say(string text, NoticeLevel level)
    {
        // What The Person Saw, So A Report Can Be Answered
        s_logger.Info($"Said \"{text}\"");
        Said?.Invoke(text, level);
    }

    private void Set(RoomState served, string? code)
    {
        if (_served == served && Code == code)
        {
            return;
        }

        (_served, Code) = (served, code);
        Changed?.Invoke();
    }
}
