using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class Hosting(Action<SecureChannel> joined)
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_retryAfter = TimeSpan.FromSeconds(10);

    private readonly Lock _gate = new();
    private CancellationTokenSource? _room;
    private TaskCompletionSource _wake = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private RoomState _served = RoomState.Connecting;
    private volatile bool _locked;
    private volatile bool _full;

    public event Action? Changed;

    public event Action<string, NoticeLevel>? Said;

    public RoomState State =>
        _served != RoomState.Open ? _served
        : _locked ? RoomState.Locked
        : _full ? RoomState.Full
        : RoomState.Open;

    public string? Code { get; private set; }

    public async Task RunAsync(Uri server, CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            // Taken before the try, so a Try Now meanwhile still wakes the wait
            var wake = _wake.Task;
            using var room = CancellationTokenSource.CreateLinkedTokenSource(stop);
            Serve(room);
            try
            {
                await ServeRoomAsync(server, room.Token);
            }
            catch (OperationCanceledException) when (room.IsCancellationRequested) { }
            catch (OutdatedException)
            {
                s_logger.Warn("Needs A Newer Version");
                Set(RoomState.Outdated, null);
                return;
            }
            catch (Exception exception)
            {
                if (Peer.IsNetworkFailure(exception))
                {
                    s_logger.Warn($"Failed To Reach The Relay, {exception.GetType().Name}");
                }
                else
                {
                    s_logger.Error(exception, "Failed To Host");
                }

                Set(RoomState.Offline, null);
                await Task.WhenAny(wake, Task.Delay(s_retryAfter, stop));
            }
            finally
            {
                Serve(null);
            }
        }
    }

    public void Lock(bool locked)
    {
        _locked = locked;
        Changed?.Invoke();
    }

    public void SetFull(bool full)
    {
        if (_full != full)
        {
            _full = full;
            Changed?.Invoke();
        }
    }

    public void NewCode()
    {
        lock (_gate)
        {
            _room?.Cancel();
        }

        var wake = _wake;
        _wake = new(TaskCreationOptions.RunContinuationsAsynchronously);
        wake.TrySetResult();
    }

    private void Serve(CancellationTokenSource? room)
    {
        lock (_gate)
        {
            _room = room;
        }
    }

    private async Task ServeRoomAsync(Uri server, CancellationToken room)
    {
        Set(RoomState.Connecting, null);
        await using var peer = await Peer.HostAsync(server, room);
        var code = PartyCode.Create(peer.Room);
        Set(RoomState.Open, code);
        do
        {
            try
            {
                await WaitForGuestAsync(peer, room);
            }
            catch (RelayClosedException)
            {
                return;
            }
        } while (await ProvedAsync(peer, code, room));
    }

    private async Task WaitForGuestAsync(Peer peer, CancellationToken room)
    {
        await peer.WaitForPeerAsync(room);
        while (_locked || _full)
        {
            var locked = _locked;
            s_logger.Info($"Turned Away A Join, {(locked ? "Locked" : "Full")}");
            await peer.RefuseAsync(locked ? Peer.Locked : Peer.Full, room);
            await peer.WaitForPeerAsync(room);
        }
    }

    private async Task<bool> ProvedAsync(Peer peer, string code, CancellationToken room)
    {
        try
        {
            var channel = await peer.VerifyAsync(code, isHost: true, room);
            s_logger.Info("Let A Friend In");
            joined(channel);
            return true;
        }
        // One guess a code: leaving halfway counts as one too, or the code could be tried for free
        catch (Exception exception)
            when (exception is WrongCodeException or TimeoutException or InvalidDataException)
        {
            s_logger.Warn($"Refused A Join, {exception.GetType().Name}");
            Said?.Invoke(
                exception is WrongCodeException
                    ? "Here is a new code because someone entered a wrong one"
                    : "Here is a new code because a join did not finish",
                NoticeLevel.Warning
            );
            return false;
        }
    }

    private void Set(RoomState served, string? code)
    {
        if (_served != served || Code != code)
        {
            (_served, Code) = (served, code);
            Changed?.Invoke();
        }
    }
}
