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

    private const int MostFriends = 9;
    private const int LongestNote = 600;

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
    private TaskCompletionSource? _shown;

    public event Action? Changed;

    public event Action<string, NoticeLevel>? Said;

    public PartyState State { get; private set; }

    public bool IsHost { get; private set; }

    public bool Practising { get; private set; }

    public bool CodeBurned { get; private set; }

    public LobbyView? Lobby { get; private set; }

    public RoomState Room => _hosting?.State ?? RoomState.Locked;

    public string? Code => _hosting?.Code;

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
        var hosting = new Hosting(channel => Welcome(channel, settings.ServerUri));
        hosting.Changed += OnChanged;
        hosting.Said += Say;
        _hosting = hosting;
        s_logger.Info("Started A Party");
        await StartPageAsync(settings);
        await ChooseLookAsync(null, null, settings.Hat);
        await SkipGamesAsync(settings.SkippedGames ?? []);
        await SetSurprisesAsync(settings.Surprises);
        Set(PartyState.Live);
        _ = hosting.RunAsync(settings.ServerUri, stop);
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
            var channel = await Joining.ProveAsync(settings.ServerUri, typed, limit.Token);
            s_logger.Info("Joined A Party");
            var shown = new TaskCompletionSource(
                TaskCreationOptions.RunContinuationsAsynchronously
            );
            _shown = shown;
            await StartPageAsync(settings);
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
            s_logger.Warn($"Failed To Join, {exception.GetBaseException().GetType().Name}");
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

        s_logger.Info(IsHost ? "Ended The Party" : "Left The Party");
        if (!IsHost && Lobby is not { InGame: true })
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

        var hosted = IsHost;
        await LeaveAsync();
        Say(
            hosted
                ? "The page restarted so host the party again"
                : "Rejoin to play on because the page restarted",
            NoticeLevel.Warning
        );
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
            && await OwnerKey.SignAsync(challenge) is { } proof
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
                is { Game: not null, Rows.Length: > 0 and <= MostFriends + 1 } counted
        )
        {
            var stats = Stats.Load();
            stats.With(counted).Save();
            return stats.BeatenBy(counted);
        }

        return [];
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
                "full" => "The party is full",
                "mismatch" => "Update both copies because the host has another version",
                _ when State == PartyState.Joining =>
                    "No answer from the host so check the internet on both PCs",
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

        Lobby = lobby;
        if (State == PartyState.Joining)
        {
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
            RefusedException => "This party is full",
            OperationCanceledException or TimeoutException =>
                "No answer from the host so check the internet on both PCs",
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
        catch (JsonException)
        {
            s_logger.Warn($"Failed To Read {typeof(T).Name}");
            return null;
        }
    }

    private CancellationToken Begin(IJSRuntime page, bool isHost)
    {
        _page = page;
        _self = DotNetObjectReference.Create(this);
        _stop = new CancellationTokenSource();
        (IsHost, Practising, Lobby) = (isHost, false, null);
        return _stop.Token;
    }

    private Task StartPageAsync(UserSettings settings) =>
        CallAsync(
            "letsPlayStart",
            _self,
            IsHost,
            settings.NameOrDefault,
            AppInfo.VersionText,
            settings.InstallId
        );

    private void Welcome(SecureChannel channel, Uri server)
    {
        var link = NewLink(channel, server);
        UpdateFull();
        _ = RunLinkAsync(link);
    }

    private FriendLink NewLink(SecureChannel channel, Uri server)
    {
        var link = new FriendLink(Interlocked.Increment(ref s_lastLink), channel, IsHost, server)
        {
            Linked = LinkedAsync,
            Received = ReceivedAsync,
        };
        _links[link.Id] = link;
        return link;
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

        if (IsHost)
        {
            await CallAsync("letsPlay.left", link.Id);
            UpdateFull();
            return;
        }

        await Lost(reason == "bye" ? "ended" : "lost");
    }

    private Task LinkedAsync(FriendLink link, IceServer[] ice) =>
        CallAsync("letsPlay.link", link.Id, IceList.For(ice, AppInfo.ForceTurn));

    private Task ReceivedAsync(FriendLink link, JsonElement message) =>
        FriendLink.KindOf(message) == "signal"
        && message.TryGetProperty("data", out var data)
        && data.ValueKind == JsonValueKind.String
            ? CallAsync("letsPlay.signal", link.Id, data.GetString())
            : Task.CompletedTask;

    private void UpdateFull() => _hosting?.SetFull(_links.Count >= MostFriends);

    private async Task EndAsync()
    {
        if (Interlocked.Exchange(ref _stop, null) is not { } stop)
        {
            return;
        }

        var links = _links.Values.ToList();
        _links.Clear();
        await stop.CancelAsync();
        await CallAsync("letsPlay.stop");
        await Task.WhenAll(links.Select(link => link.StopAsync()));
        if (_hosting is { } hosting)
        {
            hosting.Changed -= OnChanged;
            hosting.Said -= Say;
        }

        _self?.Dispose();
        stop.Dispose();
        (_hosting, _shown, _self, Lobby) = (null, null, null, null);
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

    private void OnChanged() => Changed?.Invoke();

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
}
