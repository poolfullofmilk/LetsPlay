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
    public const string PageLogger = "LetsPlay.Page";
    public const int MostPlayers = 10;

    private const int MostFriends = MostPlayers - 1;
    private const int LongestNote = 600;
    private const string PartyFull = "This party is full";
    private const string NoAnswer = "No answer from the host so check the internet on both PCs";

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly Logger s_pageLogger = LogManager.GetLogger(PageLogger);
    private static readonly TimeSpan s_joinLimit = TimeSpan.FromSeconds(45);
    private static readonly TimeSpan s_rejoinFor = TimeSpan.FromHours(3);
    private static readonly JsonSerializerOptions s_json = new(JsonSerializerDefaults.Web);
    private static int s_lastLink;

    private readonly ConcurrentDictionary<int, FriendLink> _links = new();
    private IJSRuntime? _page;
    private DotNetObjectReference<Party>? _self;
    private CancellationTokenSource? _stop;
    private Hosting? _hosting;
    private CancellationTokenSource? _hostingStop;
    private Handover? _handover;
    private bool _asksLog;
    private TaskCompletionSource? _shown;

    public Party()
    {
        Likes.Changed += TellLikes;
    }

    public event Action? Changed;

    public event Action<string, NoticeLevel>? Said;

    public PartyState State { get; private set; }

    public bool IsHost { get; private set; }

    public bool Practising { get; private set; }

    public bool EndsWithMe => IsHost && Lobby is not { OutlivesHost: true };

    public bool CodeBurned { get; private set; }

    public LobbyView? Lobby { get; private set; }

    public bool InGame => Lobby is { InGame: true };

    public RoomState Room => _hosting?.State ?? RoomState.Locked;

    public string? Code => _hosting?.Code;

    public Likes Likes { get; } = new();

    private bool IsBusy => State != PartyState.Off || _stop is not null;

    public string? RejoinCode { get; private set; } =
        UserSettings.Load() is { RejoinCode: { } code } settings
        && settings.RejoinUntil > DateTimeOffset.Now
            ? code
            : null;

    public async Task HostAsync(IJSRuntime page)
    {
        if (IsBusy)
        {
            return;
        }

        var settings = UserSettings.Load();
        var stop = Begin(page, isHost: true);
        s_logger.Info("Started A Party");
        await StartPageAsync(settings);
        await ChooseLookAsync(null, null, settings.Hat);
        await SkipGamesAsync(settings.SkippedGames ?? []);
        await SetSurprisesAsync(settings.Surprises);
        StartHosting(settings.ServerUri, stop);
        Set(PartyState.Live);
    }

    public async Task PracticeAsync(IJSRuntime page, string game)
    {
        if (IsBusy)
        {
            return;
        }

        var settings = UserSettings.Load();
        Begin(page, isHost: true);
        Practising = true;
        s_logger.Info($"Started Practice: Game={game}");
        await StartPageAsync(settings);
        await ChooseLookAsync(null, null, settings.Hat);
        Set(PartyState.Live);
        await CallAsync("letsPlay.practice", game);
    }

    public async Task JoinAsync(IJSRuntime page, string typed)
    {
        if (IsBusy)
        {
            return;
        }

        CodeBurned = false;
        if (PartyCode.RoomOf(typed) is null)
        {
            Say("Enter all 9 digits of the code", NoticeLevel.Warning);
            return;
        }

        var settings = UserSettings.Load();
        var stop = Begin(page, isHost: false);
        Set(PartyState.Joining);
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
        limit.CancelAfter(s_joinLimit);
        try
        {
            var channel = await Peer.ProveAsync(settings.ServerUri, typed, limit.Token);
            s_logger.Info("Joined A Party");
            var shown = new TaskCompletionSource(
                TaskCreationOptions.RunContinuationsAsynchronously
            );
            _shown = shown;
            await StartPageAsync(settings);
            limit.Token.ThrowIfCancellationRequested();
            _ = RunLinkAsync(NewLink(channel, settings.ServerUri));
            await shown.Task.WaitAsync(limit.Token);
            KeepForRejoin(typed);
            await ChooseLookAsync(null, null, settings.Hat);
        }
        catch (OperationCanceledException) when (stop.IsCancellationRequested) { }
        catch (Exception exception)
            when (exception is WrongCodeException or RefusedException or OutdatedException
                || Peer.IsNetworkFailure(exception)
            )
        {
            s_logger.Warn($"Failed To Join: Error={exception.GetBaseException().GetType().Name}");
            CodeBurned = exception is WrongCodeException;
            if (exception is WrongCodeException or NoRoomException)
            {
                KeepForRejoin(null);
            }

            if (exception is not OutdatedException)
            {
                var why = WhyNotJoined(exception);
                Say(
                    why ?? "No answer from the server so check your internet",
                    why is null ? NoticeLevel.Error : NoticeLevel.Warning
                );
            }

            await EndAsync();
        }
    }

    public async Task LeaveAsync()
    {
        if (State == PartyState.Off)
        {
            return;
        }

        s_logger.Info(EndsWithMe ? "Ended The Party" : "Left The Party");
        if (!IsHost && !InGame)
        {
            KeepForRejoin(null);
        }

        await EndAsync();
    }

    public async Task EndAfterReloadAsync()
    {
        if (State == PartyState.Off)
        {
            return;
        }

        var says =
            EndsWithMe ? "The page restarted so host the party again"
            : IsHost ? "The page restarted so ask a friend for the new code"
            : "Rejoin to play on because the page restarted";
        await LeaveAsync();
        Say(says, NoticeLevel.Warning);
    }

    public void Lock(bool locked) => _hosting?.Lock(locked);

    public void NewCode() => _hosting?.NewCode();

    public Task CopyCodeAsync() =>
        Code is { } code
            ? CopyAsync(
                "Code copied",
                "Read the code out because it did not copy",
                "letsPlay.copy",
                code
            )
            : Task.CompletedTask;

    public Task CopyPictureAsync() =>
        CopyAsync("Picture copied", "Could not copy the picture", "letsPlay.copyPicture");

    public Task BackToLobbyAsync() => CallAsync("letsPlay.lobby");

    public Task VoteAsync(string what) => CallAsync("letsPlay.vote", what);

    public async Task ForceAsync(string what)
    {
        if (
            OwnerKey.IsHere
            && await AskAsync<string>("letsPlay.challenge", what) is { } challenge
            && await Task.Run(() => OwnerKey.Sign(challenge)) is { } proof
        )
        {
            await CallAsync("letsPlay.force", what, proof);
        }
    }

    public Task SetReadyAsync(bool ready) => CallAsync("letsPlay.ready", ready);

    public Task ChooseAsync(string game) => CallAsync("letsPlay.choose", game);

    public Task ChooseLengthAsync(string length) => CallAsync("letsPlay.length", length);

    public Task ChooseMapAsync(string map) => CallAsync("letsPlay.map", map);

    public Task SeatBotAsync(bool plays) => CallAsync("letsPlay.bot", plays);

    public Task ChooseLookAsync(int? shape, int? colour, int? hat = null) =>
        CallAsync("letsPlay.look", shape, colour, hat);

    public Task SkipGamesAsync(IReadOnlyCollection<string> games) =>
        CallAsync("letsPlay.skip", games);

    public Task SetSurprisesAsync(bool on) => CallAsync("letsPlay.surprises", on);

    public void Say(string text, NoticeLevel level)
    {
        s_logger.Info($"Said \"{text}\"");
        Said?.Invoke(text, level);
    }

    [JSInvokable]
    public Task Practised() => Practising ? EndAsync() : Task.CompletedTask;

    [JSInvokable]
    public string[] Count(string json)
    {
        if (
            State != PartyState.Off
            && Read<CountedView>(json)
                is { Game: not null, Rows.Length: > 0 and <= MostPlayers } counted
        )
        {
            var stats = Stats.Load();
            Stats.Update(stored => stored.With(counted));
            return stats.BeatenBy(counted);
        }

        return [];
    }

    [JSInvokable]
    public void Picked(string game, string over)
    {
        if (State != PartyState.Off && Stats.IsGame(game) && Stats.IsGame(over))
        {
            Stats.Update(stats => stats.WithPick(game, over));
        }
    }

    [JSInvokable]
    public void Like(string game, bool liked)
    {
        if (State != PartyState.Off && Stats.IsGame(game))
        {
            Likes.Press(game, liked);
        }
    }

    [JSInvokable]
    public async Task HandOver(int slot, string[] keys, bool hostLeft)
    {
        if (
            _stop is null
            || _handover is { IsTaken: false }
            || keys.Length is 0 or > MostFriends
            || Lobby?.Players.FirstOrDefault(player => player.Slot == slot) is not { } next
        )
        {
            return;
        }

        var leads = slot == Lobby.You;
        var server = UserSettings.Load().ServerUri;
        FriendLink[] links =
        [
            .. keys.Select(key => SecureChannel.FromKey(key, leads))
                .OfType<SecureChannel>()
                .Select(channel => LinkOf(channel, leads, server)),
        ];
        var handover = new Handover(links, () =>
            TakeOverAsync(links, leads, leads ? "You host now" : $"{next.Name} hosts now")
        );
        _handover = handover;
        s_logger.Info(leads ? "Started Taking Over The Party" : "Started Following The Next Host");
        if (!hostLeft)
        {
            var lost = IsHost ? "your friends" : "the host";
            Say($"Lost the connection to {lost} so hold on a moment", NoticeLevel.Warning);
        }
        else if (leads)
        {
            await handover.TakeAsync();
        }

        foreach (var link in links)
        {
            _ = RunLinkAsync(link);
        }
    }

    [JSInvokable]
    public async Task Stay()
    {
        if (_handover is { IsTaken: false } handover)
        {
            _handover = null;
            await Task.WhenAll(handover.Links.Select(link => link.StopAsync()));
        }
    }

    [JSInvokable]
    public Task Signal(int id, string data) =>
        _links.TryGetValue(id, out var link)
            ? link.SendAsync(new { kind = "signal", data })
            : Task.CompletedTask;

    [JSInvokable]
    public async Task Drop(int id)
    {
        if (_links.TryRemove(id, out var link))
        {
            await link.StopAsync();
            UpdateFull();
        }
    }

    [JSInvokable]
    public async Task Lost(string reason)
    {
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
                "full" => PartyFull,
                "mismatch" => "Update both copies because the host has another version",
                _ when State == PartyState.Joining => NoAnswer,
                _ => "Lost the connection to the host",
            },
            reason is "ended" or "full" ? NoticeLevel.Info : NoticeLevel.Warning
        );
        await EndAsync();
    }

    [JSInvokable]
    public void Note(string text)
    {
        if (State != PartyState.Off && !string.IsNullOrWhiteSpace(text))
        {
            s_pageLogger.Info(
                string.Concat(
                    text.Take(LongestNote).Select(letter => char.IsControl(letter) ? ' ' : letter)
                )
            );
        }
    }

    [JSInvokable]
    public void Show(string json)
    {
        if (Read<LobbyView>(json) is not { } lobby)
        {
            return;
        }

        if (lobby.StartsIn is not null && Lobby?.StartsIn is null)
        {
            Likes.Ask();
        }

        Lobby = lobby;
        if (_asksLog)
        {
            _asksLog = false;
            _ = ForceAsync("log");
        }

        Set(State == PartyState.Joining ? PartyState.Live : State);
        _shown?.TrySetResult();
    }

    private static string? WhyNotJoined(Exception exception) =>
        exception switch
        {
            NoRoomException => "No open party with this code",
            WrongCodeException => "That code was wrong so ask the host for the new one",
            TooManyTriesException => "Wait a minute before you try again",
            RefusedException { Locked: true } => "This party is locked so ask the host to open it",
            RefusedException => PartyFull,
            OperationCanceledException or TimeoutException => NoAnswer,
            RelayClosedException or InvalidDataException =>
                "This code stopped working so ask the host for the new one",
            _ => null,
        };

    private static T? Read<T>(string json)
        where T : class
    {
        try
        {
            return JsonSerializer.Deserialize<T>(json, s_json);
        }
        catch (JsonException exception)
        {
            s_logger.Warn($"Failed To Read {typeof(T).Name}: Error={exception.GetType().Name}");
            return null;
        }
    }

    private CancellationToken Begin(IJSRuntime page, bool isHost)
    {
        _page = page;
        _self = DotNetObjectReference.Create(this);
        _stop = new CancellationTokenSource();
        (IsHost, _asksLog, Practising, Lobby) = (isHost, !isHost, false, null);
        return _stop.Token;
    }

    private async Task StartPageAsync(UserSettings settings)
    {
        await CallAsync(
            "letsPlayStart",
            _self,
            IsHost,
            settings.NameOrDefault,
            AppInfo.VersionText,
            settings.InstallId
        );
        TellLikes();
        Likes.Ask();
    }

    private void Welcome(SecureChannel channel, Uri server)
    {
        if (_stop is null || !IsHost)
        {
            channel.Dispose();
            return;
        }

        var link = NewLink(channel, server);
        UpdateFull();
        _ = RunLinkAsync(link);
    }

    private FriendLink NewLink(SecureChannel channel, Uri server)
    {
        var link = LinkOf(channel, IsHost, server);
        _links[link.Id] = link;
        return link;
    }

    private FriendLink LinkOf(SecureChannel channel, bool isHost, Uri server) =>
        new(Interlocked.Increment(ref s_lastLink), channel, isHost, server)
        {
            Linked = LinkedAsync,
            Received = ReceivedAsync,
        };

    private void StartHosting(Uri server, CancellationToken stop)
    {
        _hosting = new Hosting(channel => Welcome(channel, server));
        _hosting.Changed += OnHostingChanged;
        _hosting.Said += Say;
        _hostingStop = CancellationTokenSource.CreateLinkedTokenSource(stop);
        _ = _hosting.RunAsync(server, _hostingStop.Token);
    }

    private async Task StopHostingAsync()
    {
        if (_hosting is { } hosting)
        {
            hosting.Changed -= OnHostingChanged;
            hosting.Said -= Say;
        }

        if (_hostingStop is { } stop)
        {
            await stop.CancelAsync();
        }

        (_hosting, _hostingStop) = (null, null);
    }

    private async Task TakeOverAsync(FriendLink[] links, bool leads, string says)
    {
        if (_stop is not { } stop)
        {
            return;
        }

        _ = Task.WhenAll(_links.Values.Select(link => link.StopAsync(saysBye: false)));
        _links.Clear();
        foreach (var link in links)
        {
            _links[link.Id] = link;
        }

        (IsHost, _asksLog) = (leads, !leads);
        KeepForRejoin(null);
        await StopHostingAsync();
        await CallAsync("letsPlay.takeOver", leads);
        if (stop.IsCancellationRequested)
        {
            return;
        }

        if (leads)
        {
            StartHosting(UserSettings.Load().ServerUri, stop.Token);
            UpdateFull();
        }

        Say(says, NoticeLevel.Info);
        Changed?.Invoke();
    }

    private async Task RunLinkAsync(FriendLink link)
    {
        var reason = "failed";
        try
        {
            reason = await link.RunAsync();
        }
        catch (Exception exception)
        {
            s_logger.Error(exception, "Failed In A Link");
        }

        var wasHere = _links.TryRemove(new(link.Id, link));
        if (reason == "stopped" || !wasHere)
        {
            return;
        }

        if (IsHost || reason == "bye")
        {
            await CallAsync("letsPlay.left", link.Id);
            UpdateFull();
            return;
        }

        await Lost("lost");
    }

    private async Task LinkedAsync(FriendLink link, IceServer[] ice)
    {
        if (_handover is { } handover && handover.Links.Contains(link))
        {
            await handover.TakeAsync();
        }

        if (!_links.ContainsKey(link.Id))
        {
            return;
        }

        await CallAsync("letsPlay.link", link.Id, IceList.For(ice, AppInfo.ForceTurn));
        await TellCodeAsync(link);
    }

    private Task ReceivedAsync(FriendLink link, JsonElement message)
    {
        var kind = FriendLink.KindOf(message);
        if (
            kind is null
            || !message.TryGetProperty("data", out var data)
            || data.ValueKind != JsonValueKind.String
            || data.GetString() is not { } text
        )
        {
            return Task.CompletedTask;
        }

        if (kind == "code" && !IsHost && PartyCode.RoomOf(text) is not null)
        {
            KeepForRejoin(text);
        }

        return kind == "signal" ? CallAsync("letsPlay.signal", link.Id, text) : Task.CompletedTask;
    }

    private Task TellCodeAsync(FriendLink link) =>
        IsHost && Code is { } code
            ? link.SendAsync(new { kind = "code", data = code })
            : Task.CompletedTask;

    private void UpdateFull() => _hosting?.SetFull(_links.Count >= MostFriends);

    private async Task EndAsync()
    {
        if (Interlocked.Exchange(ref _stop, null) is not { } stop)
        {
            return;
        }

        var links = _links.Values.Union(_handover?.Links ?? []).ToList();
        _links.Clear();
        await stop.CancelAsync();
        await CallAsync("letsPlay.stop");
        await Task.WhenAll(links.Select(link => link.StopAsync()));
        await StopHostingAsync();
        _self?.Dispose();
        stop.Dispose();
        (_handover, _shown, _self, Lobby) = (null, null, null, null);
        Set(PartyState.Off);
    }

    private Task CallAsync(string function, params object?[] arguments) =>
        _page?.CallAsync(function, arguments) ?? Task.CompletedTask;

    private Task<T?> AskAsync<T>(string function, params object?[] arguments) =>
        _page?.AskAsync<T>(function, arguments) ?? Task.FromResult<T?>(default);

    private async Task CopyAsync(
        string copied,
        string failed,
        string function,
        params object?[] arguments
    )
    {
        if (await AskAsync<bool>(function, arguments))
        {
            Say($"{copied} and ready to paste in Discord", NoticeLevel.Info);
        }
        else
        {
            Say(failed, NoticeLevel.Warning);
        }
    }

    private void OnHostingChanged()
    {
        Changed?.Invoke();
        foreach (var link in _links.Values)
        {
            _ = TellCodeAsync(link);
        }
    }

    private void TellLikes()
    {
        if (_stop is not null)
        {
            _ = CallAsync("letsPlay.likes", Likes.Totals, Likes.Mine);
        }
    }

    private void KeepForRejoin(string? code)
    {
        if (code is null && RejoinCode is null)
        {
            return;
        }

        RejoinCode = code;
        UserSettings.Update(settings =>
            settings with
            {
                RejoinCode = code,
                RejoinUntil = DateTimeOffset.Now + s_rejoinFor,
            }
        );
    }

    private void Set(PartyState state)
    {
        State = state;
        Changed?.Invoke();
    }

    private sealed class Handover(FriendLink[] links, Func<Task> takeAsync)
    {
        private readonly Lazy<Task> _taken = new(takeAsync);

        public FriendLink[] Links { get; } = links;

        public bool IsTaken => _taken.IsValueCreated;

        public Task TakeAsync() => _taken.Value;
    }
}
