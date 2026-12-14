using System.Collections.Concurrent;
using System.Text.Json;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Storage;
using Microsoft.JSInterop;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class Party
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    // The Page's Own Lines, Apart From The App's
    public const string PageLogger = "LetsPlay.Page";
    private static readonly Logger s_pageLogger = LogManager.GetLogger(PageLogger);

    // Ten At Most, The Host And Nine Friends
    private const int MostFriends = 9;

    // Proved, Linked And Shown The Lobby Within This
    private static readonly TimeSpan s_joinLimit = TimeSpan.FromSeconds(45);

    // A Marathon And Then Some
    private static readonly TimeSpan s_rejoinFor = TimeSpan.FromHours(3);
    private static readonly JsonSerializerOptions s_json = new(JsonSerializerDefaults.Web);

    // Never Reused, So A Late Call Finds Nothing
    private static int s_numbered;

    private readonly ConcurrentDictionary<int, FriendLink> _links = new();
    private IJSRuntime? _page;
    private DotNetObjectReference<Party>? _self;
    private CancellationTokenSource? _stop;
    private Hosting? _hosting;
    private TaskCompletionSource? _shown;

    public PartyState State { get; private set; }

    public bool IsHost { get; private set; }

    public RoomState Room => _hosting?.State ?? RoomState.Locked;

    public string? Code => _hosting?.Code;

    // The Players As The Page Last Showed Them
    public LobbyView? Lobby { get; private set; }

    // True When The Last Join Burned Its Code
    public bool CodeBurned { get; private set; }

    // The Code To Rejoin With, Until That Party Ends
    public string? RejoinCode { get; private set; } =
        UserSettings.Load() is { RejoinCode: { } code } settings
        && settings.RejoinUntil > DateTimeOffset.Now
            ? code
            : null;

    public event Action? Changed;

    // A Line For The Snackbar, Shown By The Layout
    public event Action<string, NoticeLevel>? Said;

    public async Task HostAsync(IJSRuntime page)
    {
        // A Second Click While The Page Starts Finds It Begun
        if (State != PartyState.Off || _stop is not null)
        {
            return;
        }

        var settings = UserSettings.Load();
        var stop = Begin(page, isHost: true);
        var hosting = new Hosting(channel => JoinedAsync(channel, settings.ServerUri));
        hosting.Changed += OnChanged;
        hosting.Said += Say;
        _hosting = hosting;
        s_logger.Info("Started A Party");
        await page.CallAsync(
            "letsPlayStart",
            _self,
            true,
            settings.NameOrDefault,
            AppInfo.VersionText,
            settings.InstallId
        );
        Set(PartyState.Live);
        _ = hosting.RunAsync(settings.ServerUri, stop);
    }

    public async Task JoinAsync(IJSRuntime page, string typed)
    {
        if (State != PartyState.Off)
        {
            return;
        }

        // A Burned Code Is Old News By The Next Try, Or A Half Typed Code Was Cleared For It
        CodeBurned = false;
        if (PartyCode.RoomOf(typed) is null)
        {
            Say("Enter all 9 digits of the code", NoticeLevel.Warning);
            return;
        }

        var settings = UserSettings.Load();
        var stop = Begin(page, isHost: false);
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
        limit.CancelAfter(s_joinLimit);
        Set(PartyState.Joining);
        try
        {
            var channel = await Joining.ProveAsync(settings.ServerUri, typed, limit.Token);
            s_logger.Info("Joined A Party");
            var shown = new TaskCompletionSource(
                TaskCreationOptions.RunContinuationsAsynchronously
            );
            _shown = shown;
            await page.CallAsync(
                "letsPlayStart",
                _self,
                false,
                settings.NameOrDefault,
                AppInfo.VersionText,
                settings.InstallId
            );
            var link = NewLink(channel, isHost: false, settings.ServerUri);
            _ = RunLinkAsync(link);

            // In Once The Host's Page Sends Its Lobby
            await shown.Task.WaitAsync(limit.Token);
            KeepForRejoin(typed);
            return;
        }
        catch (OperationCanceledException) when (stop.IsCancellationRequested)
        {
            // Left Before It Finished
            return;
        }
        catch (OperationCanceledException)
        {
            Say("Could not connect, check the internet on both PCs", NoticeLevel.Warning);
        }
        catch (NoRoomException)
        {
            KeepForRejoin(null);
            Say("No open party with this code", NoticeLevel.Warning);
        }
        catch (WrongCodeException)
        {
            // Their App Burns That Code And Shows A New One
            CodeBurned = true;
            KeepForRejoin(null);
            s_logger.Warn("Entered A Wrong Code");
            Say("Wrong code, ask the host for the new one", NoticeLevel.Warning);
        }
        catch (TooManyTriesException)
        {
            Say("Too many tries, wait a minute and try again", NoticeLevel.Warning);
        }
        catch (RefusedException refused)
        {
            Say(
                refused.Locked
                    ? "This party is locked, ask the host to open it"
                    : "This party is full",
                NoticeLevel.Warning
            );
        }
        catch (OutdatedException)
        {
            // The Page Shows How To Get The Newest
            s_logger.Warn("Needs A Newer Version");
        }
        catch (TimeoutException)
        {
            Say("Could not connect, check the internet on both PCs", NoticeLevel.Warning);
        }
        catch (Exception exception) when (exception is RelayClosedException or InvalidDataException)
        {
            // New Code And A Wrong Guess By Someone Else Close The Room Mid Join, The Party Goes On
            Say("This code stopped working, ask the host for the current one", NoticeLevel.Warning);
        }
        catch (Exception exception) when (Peer.IsNetworkFailure(exception))
        {
            s_logger.Warn(
                $"Failed To Reach The Relay, {exception.GetBaseException().GetType().Name}"
            );
            Say("Could not reach the server, check your internet", NoticeLevel.Error);
        }

        await EndAsync();
    }

    public async Task LeaveAsync()
    {
        if (State == PartyState.Off)
        {
            return;
        }

        s_logger.Info(IsHost ? "Ended The Party" : "Left The Party");

        // Between Games Nothing Waits For Them
        if (!IsHost && Lobby?.Phase != "game")
        {
            KeepForRejoin(null);
        }

        await EndAsync();
    }

    public Task BackToLobbyAsync()
    {
        return CallAsync("letsPlay.lobby");
    }

    public void Lock(bool locked)
    {
        _hosting?.Lock(locked);
    }

    public void NewCode()
    {
        _hosting?.NewCode();
    }

    public Task SetReadyAsync(bool ready)
    {
        return CallAsync("letsPlay.ready", ready);
    }

    public Task ChooseAsync(string game)
    {
        return CallAsync("letsPlay.choose", game);
    }

    public Task ChooseLengthAsync(string length)
    {
        return CallAsync("letsPlay.length", length);
    }

    public Task ChooseMapAsync(string map)
    {
        return CallAsync("letsPlay.map", map);
    }

    public Task SeatBotAsync(bool plays)
    {
        return CallAsync("letsPlay.bot", plays);
    }

    // A Shape Or A Colour, Whichever Is Not Null
    public Task ChooseLookAsync(int? shape, int? colour)
    {
        return CallAsync("letsPlay.look", shape, colour);
    }

    [JSInvokable]
    public Task Signal(int id, string data)
    {
        return _links.TryGetValue(id, out var link)
            ? link.SendAsync(new { kind = "signal", data })
            : Task.CompletedTask;
    }

    [JSInvokable]
    public async Task Drop(int id)
    {
        // Their Seat Ran Out, Or They Never Came
        if (_links.TryRemove(id, out var link))
        {
            await link.StopAsync();
            UpdateFull();
        }
    }

    [JSInvokable]
    public async Task Lost(string reason)
    {
        // The Host Left, Was Full, Or Went Silent
        if (State == PartyState.Off || IsHost)
        {
            return;
        }

        if (reason == "ended")
        {
            KeepForRejoin(null);
        }

        Say(
            reason switch
            {
                "ended" => "The host ended the party",
                "full" => "The party is full",
                "mismatch" => "The host has another version, update both to the newest",
                // Never In, So Nothing Was Lost
                _ when State == PartyState.Joining =>
                    "Could not connect to the host, check the internet on both PCs",
                _ => "Lost the connection to the host",
            },
            reason is "lost" or "mismatch" ? NoticeLevel.Warning : NoticeLevel.Info
        );
        await EndAsync();
    }

    // A Reloaded Page Lost Every Link, So The Party Ends Here Too, Where It Stayed Half Alive
    public async Task EndAfterReloadAsync()
    {
        if (State == PartyState.Off)
        {
            return;
        }

        var hosted = IsHost;
        await LeaveAsync();
        Say(
            hosted
                ? "The page restarted and the party ended, host it again"
                : "The page restarted, rejoin to play on",
            NoticeLevel.Warning
        );
    }

    // Copied For Discord, And Said Either Way So The Host Knows
    public async Task CopyCodeAsync(IJSRuntime page)
    {
        if (Code is not { } code)
        {
            return;
        }

        var copied = false;
        try
        {
            copied = await page.InvokeAsync<bool>("letsPlay.copy", code);
        }
        catch (Exception exception)
            when (exception is JSException or JSDisconnectedException or TaskCanceledException)
        {
            // Not Copied, Said Below
        }

        Say(
            copied ? "Code copied, paste it in Discord" : "Could not copy, read the code out",
            copied ? NoticeLevel.Info : NoticeLevel.Warning
        );
    }

    [JSInvokable]
    public void Note(string text)
    {
        // One Short Line Each, Only While A Party Runs
        if (State != PartyState.Off && !string.IsNullOrWhiteSpace(text))
        {
            s_pageLogger.Info(
                string.Concat(
                    text.Take(600).Select(letter => char.IsControl(letter) ? ' ' : letter)
                )
            );
        }
    }

    [JSInvokable]
    public void Show(string lobby)
    {
        try
        {
            Lobby = JsonSerializer.Deserialize<LobbyView>(lobby, s_json);
        }
        catch (JsonException)
        {
            s_logger.Warn("Failed To Read The Lobby");
            return;
        }

        if (State == PartyState.Joining)
        {
            Set(PartyState.Live);
            _shown?.TrySetResult();
            return;
        }

        Changed?.Invoke();
    }

    private CancellationToken Begin(IJSRuntime page, bool isHost)
    {
        _page = page;
        IsHost = isHost;
        Lobby = null;
        _self = DotNetObjectReference.Create(this);
        _stop = new CancellationTokenSource();
        return _stop.Token;
    }

    private Task JoinedAsync(SecureChannel channel, Uri server)
    {
        // A Friend Proved The Code, Their Own Link Comes Next
        var link = NewLink(channel, isHost: true, server);
        UpdateFull();
        _ = RunLinkAsync(link);
        return Task.CompletedTask;
    }

    private FriendLink NewLink(SecureChannel channel, bool isHost, Uri server)
    {
        var link = new FriendLink(Interlocked.Increment(ref s_numbered), channel, isHost, server)
        {
            Linked = LinkedAsync,
            Received = ReceivedAsync,
        };
        _links[link.Id] = link;
        return link;
    }

    private async Task RunLinkAsync(FriendLink link)
    {
        string reason;
        try
        {
            reason = await link.RunAsync();
        }
        catch (Exception exception)
        {
            // Anything Unexpected Ends That Link, Never The App
            s_logger.Error(exception, "Failed In A Link");
            reason = "failed";
        }

        var wasHere = _links.TryRemove(new(link.Id, link));
        if (reason == "stopped" || !wasHere)
        {
            return;
        }

        if (IsHost)
        {
            // Gone Or Never Linked, The Seat Frees
            await CallAsync("letsPlay.left", link.Id);
            UpdateFull();
            return;
        }

        if (reason == "bye")
        {
            KeepForRejoin(null);
        }

        Say(
            reason == "bye" ? "The host ended the party"
                // Never In, So Nothing Was Lost
                : State == PartyState.Joining
                    ? "Could not connect to the host, check the internet on both PCs"
                : "Lost the connection to the host",
            reason == "bye" ? NoticeLevel.Info : NoticeLevel.Warning
        );
        await EndAsync();
    }

    private Task LinkedAsync(FriendLink link, IceServer[] ice)
    {
        return CallAsync("letsPlay.link", link.Id, IceList.For(ice, AppInfo.ForceTurn));
    }

    private Task ReceivedAsync(FriendLink link, JsonElement message)
    {
        return
            FriendLink.KindOf(message) == "signal"
            && message.TryGetProperty("data", out var data)
            && data.ValueKind == JsonValueKind.String
            ? CallAsync("letsPlay.signal", link.Id, data.GetString())
            : Task.CompletedTask;
    }

    private void UpdateFull()
    {
        _hosting?.SetFull(_links.Count >= MostFriends);
    }

    private async Task EndAsync()
    {
        // Once, However Many Ways It Ends At Once
        if (Interlocked.Exchange(ref _stop, null) is not { } stop)
        {
            return;
        }

        var page = _page;
        var links = _links.Values.ToList();
        _links.Clear();
        await stop.CancelAsync();

        // Goodbye Over The Page's Links And Every Relay Link
        if (page is not null)
        {
            await page.CallAsync("letsPlay.stop");
        }

        await Task.WhenAll(links.Select(link => link.StopAsync()));
        if (_hosting is { } hosting)
        {
            hosting.Changed -= OnChanged;
            hosting.Said -= Say;
        }

        _hosting = null;
        _shown = null;
        Lobby = null;
        _self?.Dispose();
        _self = null;
        stop.Dispose();
        Set(PartyState.Off);
    }

    private Task CallAsync(string function, params object?[] arguments)
    {
        return _page is { } page ? page.CallAsync(function, arguments) : Task.CompletedTask;
    }

    private void OnChanged()
    {
        Changed?.Invoke();
    }

    public void Say(string text, NoticeLevel level)
    {
        // What The Person Saw, So A Report Can Be Answered
        s_logger.Info($"Said \"{text}\"");
        Said?.Invoke(text, level);
    }

    private void KeepForRejoin(string? code)
    {
        if (code is null && RejoinCode is null)
        {
            return;
        }

        // Saved Too, So A Restarted App Still Knows It
        RejoinCode = code;
        (
            UserSettings.Load() with
            {
                RejoinCode = code,
                RejoinUntil = DateTimeOffset.Now + s_rejoinFor,
            }
        ).Save();
    }

    private void Set(PartyState state)
    {
        State = state;
        Changed?.Invoke();
    }
}
