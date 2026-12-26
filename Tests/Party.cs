#:project ../LetsPlay.Services/LetsPlay.Services.csproj
#:property TargetFramework=net11.0-windows10.0.26100.0
#:property PublishAot=false
#:property Nullable=enable

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Threading.Channels;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;

var testFolder = AppContext.GetData("EntryPointFileDirectoryPath") as string ?? "Tests";
var relayFolder = Path.GetFullPath(
    Path.Combine(testFolder, "..", "..", "LetsRelay", "LetsRelay", "bin", "Debug", "net11.0")
);
if (!File.Exists(Path.Combine(relayFolder, "LetsRelay.dll")))
{
    Console.WriteLine($"Build LetsRelay first, nothing at {relayFolder}");
    return 1;
}

var root = Path.Combine(Path.GetTempPath(), $"LetsPlay Party {Guid.NewGuid():N}");
Environment.SetEnvironmentVariable("LETSPLAY_ROOT", root);
var results = new List<bool>();
var server = new Uri("ws://localhost:5181/letsplay");
using var web = new HttpClient();
using var stop = new CancellationTokenSource();
var hostChannels = new ConcurrentDictionary<string, SecureChannel>();
var said = new ConcurrentQueue<string>();
var sides = new List<(Side Host, Side Friend)>();

CheckHelpers();
await CheckSecureChannelAsync();
var relay = await StartRelayAsync();
UserSettings.Update(settings => settings with { Server = server.AbsoluteUri });
var likes = new Likes();
var hosting = new Hosting(channel => hostChannels[channel.LinkId] = channel);
hosting.Said += (text, _) => said.Enqueue(text);
var hostingRun = hosting.RunAsync(server, stop.Token);
try
{
    Check(
        "Opens A Room",
        await UntilAsync(() => hosting.State == RoomState.Open && hosting.Code is { Length: 9 }, 10)
    );
    var firstCode = hosting.Code ?? "";
    Check("Lets Friend One In", await JoinAsync(firstCode));
    Check("Talks Both Ways", await TalksAsync(sides[0], "hello"));

    var wrongCode = firstCode[..^1] + (char)('0' + (firstCode[^1] - '0' + 1) % 10);
    Check("Refuses A Wrong Code", await RefusedAsync<WrongCodeException>(wrongCode));
    Check(
        "Burns The Code",
        await UntilAsync(
            () => hosting.State == RoomState.Open && hosting.Code is { } code && code != firstCode,
            10
        )
    );
    Check("Says Why", said.Contains("Here is a new code because someone entered a wrong one"));
    Check("Keeps Friend One", await TalksAsync(sides[0], "still here"));

    var secondCode = hosting.Code ?? "";
    var joins = await Task.WhenAll(JoinAsync(secondCode), JoinAsync(secondCode));
    Check("Lets Friends Two And Three In Together", joins.All(joined => joined));
    Check(
        "Talks To Every Friend",
        (await Task.WhenAll(sides.Select(side => TalksAsync(side, "all")))).All(talks => talks)
    );
    Check("Refuses The Burned Code", await RefusedAsync<Exception>(firstCode));

    likes.Ask();
    likes.Press("hoops", true);
    likes.Press("timber", true);
    likes.Press("timber", false);
    Check("Counts A Vote Here At Once", TextOf(likes.Totals) == "hoops 1 0, timber 0 1");
    Check("Shares It", await SharesAsync("hoops 1 0, timber 0 1"));
    await web.SendAsync(
        new(HttpMethod.Put, "http://localhost:5181/letsplay/likes")
        {
            Headers = { { "Voter", new string('a', 64) } },
            Content = JsonContent.Create(new { timber = false }),
        }
    );
    likes.Ask();
    Check(
        "Hears Everybody's Votes And Counts Its Own Once",
        await UntilAsync(() => TextOf(likes.Totals) == "hoops 1 0, timber 0 2", 10)
    );

    relay.Kill(entireProcessTree: true);
    await relay.WaitForExitAsync();
    likes.Press("hoops", true);
    likes.Press("plinko", true);
    Check(
        "Counts A Vote Without A Relay",
        TextOf(likes.Totals) == "hoops 0 0, plinko 1 0, timber 0 2"
    );
    likes = new Likes();
    Check("Keeps It Over A Restart", TextOf(likes.Totals) == "hoops 0 0, plinko 1 0, timber 0 2");
    Check("Notices The Relay Gone", await UntilAsync(() => hosting.State == RoomState.Offline, 10));
    relay = await StartRelayAsync();
    UserSettings.Update(settings => settings with { InstallId = "lost" });
    likes.Ask();
    Check(
        "Shares What The Relay Missed Under The Same Voter",
        await SharesAsync("plinko 1 0, timber 0 2")
    );
    Check("Opens A Room Again", await UntilAsync(() => hosting.State == RoomState.Open, 20));
    var relinked = await Task.WhenAll(
        sides.Select(async side =>
            await WithinAsync(side.Host.Links.Reader, 20) is not null
            && await WithinAsync(side.Friend.Links.Reader, 20) is not null
        )
    );
    Check("Links Every Friend Again", relinked.All(linked => linked));
    Check(
        "Talks Again Under New Keys",
        (await Task.WhenAll(sides.Select(side => TalksAsync(side, "back")))).All(talks => talks)
    );

    var key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    (Side Host, Side Friend) handed = (
        new(90, SecureChannel.FromKey(key, isHost: true)!, isHost: true, server),
        new(90, SecureChannel.FromKey(key, isHost: false)!, isHost: false, server)
    );
    Check(
        "Links Two Friends By A Key Alone",
        await WithinAsync(handed.Host.Links.Reader, 10) is not null
            && await WithinAsync(handed.Friend.Links.Reader, 10) is not null
            && await TalksAsync(handed, "handed over")
    );
    await handed.Friend.Link.StopAsync();

    await sides[2].Friend.Link.StopAsync();
    Check("Hears A Goodbye", await EndedAsync(sides[2].Host) == "bye");
    Check("Leaves Quietly", await EndedAsync(sides[2].Friend) == "stopped");

    var openCode = hosting.Code ?? "";
    hosting.Lock(true);
    Check(
        "Locks The Party, Code Kept",
        hosting.State == RoomState.Locked && hosting.Code == openCode
    );
    Check(
        "Tells A Join It Is Locked",
        await RefusedAsync<RefusedException>(openCode, refused => refused.Locked)
    );
    hosting.Lock(false);
    Check("Opens With The Same Code", await JoinAsync(openCode));
    hosting.SetFull(true);
    Check(
        "Tells A Join It Is Full, Code Kept",
        hosting.Code == openCode
            && await RefusedAsync<RefusedException>(openCode, refused => !refused.Locked)
    );
    hosting.SetFull(false);
    hosting.NewCode();
    Check(
        "Gives A Fresh Code",
        await UntilAsync(
            () => hosting.State == RoomState.Open && hosting.Code is { } code && code != openCode,
            10
        )
    );
}
finally
{
    await stop.CancelAsync();
    await Task.WhenAll(
        sides.SelectMany(side => new[] { side.Host.Link.StopAsync(), side.Friend.Link.StopAsync() })
    );
    await hostingRun.ContinueWith(_ => { }, TaskScheduler.Default);
    relay.Kill(entireProcessTree: true);
    await relay.WaitForExitAsync();
    Directory.Delete(root, recursive: true);
}

var failed = results.Count(passed => !passed);
Console.WriteLine(
    failed == 0 ? $"All {results.Count} Passed" : $"{failed} Of {results.Count} Failed"
);
return failed == 0 ? 0 : 1;

void Check(string name, bool passed)
{
    results.Add(passed);
    Console.WriteLine($"{(passed ? "PASS" : "FAIL")} {name}");
}

void CheckHelpers()
{
    var code = PartyCode.Create("482");
    Check(
        "Makes And Reads A Code",
        code.Length == 9
            && code.StartsWith("482", StringComparison.Ordinal)
            && PartyCode.Format("482913275") == "482 913 275"
            && PartyCode.RoomOf("482 913 275") == "482"
            && PartyCode.RoomOf("482-913-275") == "482"
            && PartyCode.RoomOf("4829 132 755") == "4829"
            && PartyCode.RoomOf("48291327") is null
            && PartyCode.RoomOf(null) is null
    );
    Check(
        "Cleans Names",
        PlayerName.Clean("  sam   the\tman ") == "Sam the man"
            && PlayerName.Clean("\u202Eevil\u0007") == "Evil"
            && PlayerName.Clean("   ") is null
            && PlayerName.Clean(new string('a', 40))?.Length == PlayerName.MostLetters
            && PlayerName.Clean("a" + string.Concat(Enumerable.Repeat("😀", 20)))?.Length == 31
    );
    var first = new CountedView("hoops", [new("Sam", true, "20 Points", 20)]);
    var counted = new Stats([]).With(first);
    Check(
        "Tells Who Beat Their Own Best, Never The First Time",
        new Stats([]).BeatenBy(first).Length == 0
            && counted.BeatenBy(first).Length == 0
            && counted
                .BeatenBy(
                    new(
                        "hoops",
                        [new("Sam", false, "21 Points", 21), new("Alex", true, "30 Points", 30)]
                    )
                )
                .SequenceEqual(["Sam"])
            && counted.BeatenBy(new("", [new("Sam", true, "", null)])).Length == 0
    );
    var picks = new Stats([]).WithPick("hoops", "timber").WithPick("plinko", "hoops");
    Check(
        "Counts What Was Offered And What Was Picked",
        picks.Picks is { } counts
            && counts["hoops"] == new PickStats(2, 1)
            && counts["timber"] == new PickStats(1, 0)
            && picks.With(first).Picks == counts
            && !Stats.IsGame("../x")
            && !Stats.IsGame("")
    );
    var ice = IceList.For(
        [
            new(["turn:turn.cloudflare.com:80?transport=tcp"], "", "secret"),
            new(
                [
                    "turn:turn.cloudflare.com:3478?transport=udp",
                    "turns:turn.cloudflare.com:443?transport=tcp",
                    "turn:evil.example.com:3478",
                    "turn:turn.cloudflare.com:53?transport=udp",
                    "turn:turn.cloudflare.com.evil.com:443",
                ],
                "user",
                "secret"
            ),
        ],
        relayOnly: false
    );
    Check(
        "Keeps Only Cloudflare's Own TURN",
        ice.Contains("stun:stun.l.google.com:19302", StringComparison.Ordinal)
            && ice.Contains("turn:turn.cloudflare.com:3478?transport=udp", StringComparison.Ordinal)
            && ice.Contains("turns:turn.cloudflare.com:443?transport=tcp", StringComparison.Ordinal)
            && !ice.Contains("evil", StringComparison.Ordinal)
            && !ice.Contains(":53?", StringComparison.Ordinal)
            && !ice.Contains(":80", StringComparison.Ordinal)
            && ice.Contains("\"all\"", StringComparison.Ordinal)
            && IceList.For([], relayOnly: true).Contains("\"relay\"", StringComparison.Ordinal)
    );
}

async Task CheckSecureChannelAsync()
{
    var (host, friend) = await AgreeAsync("482913275", "482913275");
    Check("Agrees On The Same Code", host?.LinkId is { } id && id == friend?.LinkId);
    if (host is null || friend is null)
    {
        return;
    }

    Check("Seals Both Ways", Opens(host, friend) && Opens(friend, host));
    var message = host.Seal("hello"u8);
    friend.Open(message);
    var refused = false;
    try
    {
        friend.Open(message);
    }
    catch (AuthenticationTagMismatchException)
    {
        refused = true;
    }

    Check("Refuses A Replay", refused);
    var nonces = RandomNumberGenerator.GetBytes(64);
    var (there, back) = (host.Linked(nonces), friend.Linked(nonces));
    Check("Links Under New Keys", Opens(there, back) && Opens(back, there));
    var key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    var (next, follower) = (
        SecureChannel.FromKey(key, isHost: true),
        SecureChannel.FromKey(key, isHost: false)
    );
    Check(
        "Opens A Channel From The Next Host's Key, Never From A Bad One",
        next is not null
            && follower is not null
            && next.LinkId == follower.LinkId
            && Opens(next, follower)
            && Opens(follower, next)
            && SecureChannel.FromKey("bad", isHost: true) is null
            && SecureChannel.FromKey(Convert.ToBase64String(new byte[16]), isHost: true) is null
    );
    Check(
        "Fails Both Sides On A Wrong Code",
        await AgreeAsync("482913275", "482913276") == (null, null)
    );
}

static string TextOf(Dictionary<string, int[]>? totals)
{
    return string.Join(
        ", ",
        (totals ?? [])
            .OrderBy(total => total.Key, StringComparer.Ordinal)
            .Select(total => $"{total.Key} {string.Join(' ', total.Value)}")
    );
}

async Task<bool> SharesAsync(string totals)
{
    for (var tries = 0; tries < 20; tries++)
    {
        var heard = await web.GetFromJsonAsync<Dictionary<string, int[]>>(
            "http://localhost:5181/letsplay/likes"
        );
        if (TextOf(heard) == totals)
        {
            return true;
        }

        await Task.Delay(300);
    }

    return false;
}

static bool Opens(SecureChannel from, SecureChannel to)
{
    return to.Open(from.Seal("hello"u8)).AsSpan().SequenceEqual("hello"u8);
}

static async Task<(SecureChannel? Host, SecureChannel? Friend)> AgreeAsync(
    string hostCode,
    string friendCode
)
{
    var toFriend = Channel.CreateUnbounded<byte[]>();
    var toHost = Channel.CreateUnbounded<byte[]>();
    var host = TryAsync(hostCode, true, toFriend.Writer, toHost.Reader);
    var friend = TryAsync(friendCode, false, toHost.Writer, toFriend.Reader);
    return (await host, await friend);

    static async Task<SecureChannel?> TryAsync(
        string code,
        bool isHost,
        ChannelWriter<byte[]> writer,
        ChannelReader<byte[]> reader
    )
    {
        try
        {
            return await SecureChannel.AgreeAsync(
                code,
                isHost,
                message => writer.WriteAsync(message).AsTask(),
                () => reader.ReadAsync().AsTask()
            );
        }
        catch (WrongCodeException)
        {
            return null;
        }
    }
}

async Task<Process> StartRelayAsync()
{
    var start = new ProcessStartInfo("dotnet")
    {
        WorkingDirectory = relayFolder,
        UseShellExecute = false,
        CreateNoWindow = true,
        RedirectStandardOutput = true,
    };
    foreach (
        var argument in new[]
        {
            "LetsRelay.dll",
            "--urls",
            "http://localhost:5181",
            "--Apps:LetsPlay:Latest=0.1",
            $"--Data={Path.Combine(root, "Relay")}",
        }
    )
    {
        start.ArgumentList.Add(argument);
    }

    var process = Process.Start(start)
        ?? throw new InvalidOperationException("Relay Did Not Start");
    process.OutputDataReceived += (_, _) => { };
    process.BeginOutputReadLine();
    for (var tries = 0; tries < 100; tries++)
    {
        try
        {
            if ((await web.GetAsync("http://localhost:5181/")).IsSuccessStatusCode)
            {
                return process;
            }
        }
        catch (HttpRequestException) { }

        await Task.Delay(100);
    }

    throw new InvalidOperationException("Relay Did Not Answer");
}

async Task<bool> JoinAsync(string code)
{
    var friendChannel = await Peer.ProveAsync(server, code, stop.Token);
    SecureChannel? hostChannel = null;
    if (
        !await UntilAsync(() => hostChannels.TryRemove(friendChannel.LinkId, out hostChannel), 10)
        || hostChannel is null
    )
    {
        return false;
    }

    var number = sides.Count + 1;
    (Side Host, Side Friend) side = (
        new(number, hostChannel, isHost: true, server),
        new(number, friendChannel, isHost: false, server)
    );
    lock (sides)
    {
        sides.Add(side);
    }

    return await WithinAsync(side.Host.Links.Reader, 10) is not null
        && await WithinAsync(side.Friend.Links.Reader, 10) is not null;
}

async Task<bool> RefusedAsync<TException>(string code, Func<TException, bool>? why = null)
    where TException : Exception
{
    try
    {
        await Peer.ProveAsync(server, code, stop.Token);
        return false;
    }
    catch (TException exception)
    {
        return why?.Invoke(exception) ?? true;
    }
}

static async Task<bool> TalksAsync((Side Host, Side Friend) side, string text)
{
    await side.Host.Link.SendAsync(new { kind = "signal", data = text + " from host" });
    await side.Friend.Link.SendAsync(new { kind = "signal", data = text + " from friend" });
    return await WithinAsync(side.Friend.Messages.Reader, 5) == text + " from host"
        && await WithinAsync(side.Host.Messages.Reader, 5) == text + " from friend";
}

static async Task<string?> EndedAsync(Side side)
{
    try
    {
        return await side.Ended.WaitAsync(TimeSpan.FromSeconds(10));
    }
    catch (TimeoutException)
    {
        return null;
    }
}

static async Task<bool> UntilAsync(Func<bool> condition, int seconds)
{
    var deadline = Stopwatch.GetTimestamp() + Stopwatch.Frequency * seconds;
    while (!condition())
    {
        if (Stopwatch.GetTimestamp() > deadline)
        {
            return false;
        }

        await Task.Delay(50);
    }

    return true;
}

static async Task<TItem?> WithinAsync<TItem>(ChannelReader<TItem> reader, int seconds)
{
    try
    {
        using var limit = new CancellationTokenSource(TimeSpan.FromSeconds(seconds));
        return await reader.ReadAsync(limit.Token);
    }
    catch (OperationCanceledException)
    {
        return default;
    }
}

internal sealed class Side
{
    public Side(int number, SecureChannel channel, bool isHost, Uri server)
    {
        Link = new FriendLink(number, channel, isHost, server)
        {
            Linked = (_, ice) =>
            {
                Links.Writer.TryWrite(ice);
                return Task.CompletedTask;
            },
            Received = (_, message) =>
            {
                Messages.Writer.TryWrite(message.GetProperty("data").GetString() ?? "");
                return Task.CompletedTask;
            },
        };
        Ended = Link.RunAsync();
    }

    public FriendLink Link { get; }

    public Task<string> Ended { get; }

    public Channel<IceServer[]> Links { get; } = Channel.CreateUnbounded<IceServer[]>();

    public Channel<string> Messages { get; } = Channel.CreateUnbounded<string>();
}
