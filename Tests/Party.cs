#:project ../LetsPlay.Services/LetsPlay.Services.csproj
#:property TargetFramework=net11.0-windows10.0.26100.0
#:property PublishAot=false
#:property Nullable=enable

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Threading.Channels;
using LetsPlay.Data.Enums;
using LetsPlay.Data.ViewModels.Party;
using LetsPlay.Services.Session;

// A Host, Three Friends And A Wrong Code, Local Relay
var testFolder = AppContext.GetData("EntryPointFileDirectoryPath") as string ?? "Tests";
var relayFolder = Path.GetFullPath(
    Path.Combine(testFolder, "..", "..", "LetsRelay", "LetsRelay", "bin", "Debug", "net11.0")
);
if (!File.Exists(Path.Combine(relayFolder, "LetsRelay.dll")))
{
    Console.WriteLine($"Build LetsRelay first, nothing at {relayFolder}");
    return 1;
}

var results = new List<bool>();
var server = new Uri("ws://localhost:5181/letsplay");
using var stop = new CancellationTokenSource();
var hostChannels = new ConcurrentDictionary<string, SecureChannel>();
var said = new ConcurrentQueue<string>();
var sides = new List<(Side Host, Side Friend)>();

SecureChannel.SelfTest();
var relay = await StartRelayAsync();
var hosting = new Hosting(channel =>
{
    hostChannels[channel.LinkId] = channel;
    return Task.CompletedTask;
});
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

    // One Wrong Digit Burns The Code, Friend One Stays
    var wrongCode = firstCode[..^1] + (char)('0' + (firstCode[^1] - '0' + 1) % 10);
    Check("Refuses A Wrong Code", await RefusedAsync<WrongCodeException>(wrongCode));
    Check(
        "Burns The Code",
        await UntilAsync(
            () => hosting.State == RoomState.Open && hosting.Code is { } code && code != firstCode,
            10
        )
    );
    Check("Says Why", said.Contains("Someone entered a wrong code, here is a new one"));
    Check("Keeps Friend One", await TalksAsync(sides[0], "still here"));

    // Two Friends At Once Take Turns On The New Code
    var secondCode = hosting.Code ?? "";
    var joins = await Task.WhenAll(JoinAsync(secondCode), JoinAsync(secondCode));
    Check("Lets Friends Two And Three In Together", joins.All(joined => joined));
    Check(
        "Talks To Every Friend",
        (await Task.WhenAll(sides.Select(side => TalksAsync(side, "all")))).All(talks => talks)
    );
    Check("Refuses The Burned Code", await RefusedAsync<Exception>(firstCode));

    // The Relay Restarting Mid Party, Every Link Comes Back
    relay.Kill(entireProcessTree: true);
    await relay.WaitForExitAsync();
    Check("Notices The Relay Gone", await UntilAsync(() => hosting.State == RoomState.Offline, 10));
    relay = await StartRelayAsync();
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

    // A Friend Leaving Says Goodbye Over Their Link
    await sides[2].Friend.Link.StopAsync();
    Check("Hears A Goodbye", await EndedAsync(sides[2].Host) == "bye");
    Check("Leaves Quietly", await EndedAsync(sides[2].Friend) == "stopped");

    // Locked And Full Keep The Code And Say So, A New Code Is Fresh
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
        hosting.State == RoomState.Full
            && hosting.Code == openCode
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

async Task<Process> StartRelayAsync()
{
    // Version 0.1 Lets The Test In, Whatever Its Own Version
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
        }
    )
    {
        start.ArgumentList.Add(argument);
    }

    var process = Process.Start(start)
        ?? throw new InvalidOperationException("Relay Did Not Start");
    process.OutputDataReceived += (_, _) => { };
    process.BeginOutputReadLine();
    using var client = new HttpClient();
    for (var tries = 0; tries < 100; tries++)
    {
        try
        {
            if ((await client.GetAsync("http://localhost:5181/")).IsSuccessStatusCode)
            {
                return process;
            }
        }
        catch (HttpRequestException)
        {
            // Not Listening Yet
        }

        await Task.Delay(100);
    }

    throw new InvalidOperationException("Relay Did Not Answer");
}

async Task<bool> JoinAsync(string code)
{
    // Each Friend's Two Halves Pair Up By Link Id
    var friendChannel = await Joining.ProveAsync(server, code, stop.Token);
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
        await Joining.ProveAsync(server, code, stop.Token);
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
