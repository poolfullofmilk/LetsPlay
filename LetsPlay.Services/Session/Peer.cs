using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text.Json;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels.Party;
using NLog;

namespace LetsPlay.Services.Session;

public sealed class Peer : IAsyncDisposable
{
    public static readonly byte[] Locked = "\"locked\""u8.ToArray();
    public static readonly byte[] Full = "\"full\""u8.ToArray();
    public static readonly TimeSpan GoodbyeLimit = TimeSpan.FromSeconds(2);

    private const int LargestMessage = 64 * 1024;
    private const int KeyHalf = 32;

    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly TimeSpan s_connectLimit = TimeSpan.FromSeconds(15);
    private static readonly TimeSpan s_handshakeLimit = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan s_keepAlive = TimeSpan.FromSeconds(20);
    private static readonly JsonSerializerOptions s_json = new(JsonSerializerDefaults.Web);

    private readonly ClientWebSocket _socket;
    private readonly SemaphoreSlim _sending = new(1, 1);
    private SecureChannel? _channel;
    private Task<ValueWebSocketReceiveResult>? _receiving;
    private bool _disposed;

    private Peer(ClientWebSocket socket)
    {
        _socket = socket;
    }

    public static bool Outdated { get; private set; }

    public string Room { get; private set; } = "";

    public static Task<Peer> HostAsync(Uri server, CancellationToken cancellation) =>
        OpenAsync(
            server,
            "host",
            async peer =>
            {
                var hello = await peer.ReceiveRelayAsync(cancellation);
                peer.Room =
                    hello.GetProperty("room").GetString() is { Length: 3 or 4 } room
                    && room.All(char.IsAsciiDigit)
                        ? room
                        : throw new InvalidDataException("Unexpected Room");
            },
            cancellation
        );

    public static async Task<SecureChannel> ProveAsync(
        Uri server,
        string typed,
        CancellationToken cancellation
    )
    {
        var room = PartyCode.RoomOf(typed) ?? throw new FormatException("Not A Code");
        await using var guest = await OpenAsync(
            server,
            $"join/{room}",
            peer => peer.WaitForPeerAsync(cancellation),
            cancellation
        );
        return await guest.VerifyAsync(PartyCode.Digits(typed), isHost: false, cancellation);
    }

    public static async Task<(Peer Peer, IceServer[] Ice)> LinkAsync(
        Uri server,
        SecureChannel channel,
        bool isHost,
        CancellationToken cancellation
    )
    {
        IceServer[] ice = [];
        var peer = await OpenAsync(
            server,
            $"link/{channel.LinkId}/{(isHost ? "host" : "guest")}",
            async peer =>
            {
                ice = IceOf(await peer.ReceiveRelayAsync(cancellation));
                await peer.ShareKeysAsync(channel, isHost, cancellation);
            },
            cancellation
        );
        return (peer, ice);
    }

    public static string AddressOf(Uri server, string path) =>
        server.Scheme == "wss" || (server.Scheme == "ws" && IsNearby(server))
            ? $"{server.AbsoluteUri.TrimEnd('/')}/{path}"
            : throw new InsecureServerException();

    public static bool IsNetworkFailure(Exception exception) =>
        exception
            is WebSocketException
                or HttpRequestException
                or IOException
                or InvalidDataException
                or JsonException
                or KeyNotFoundException
                or RelayClosedException
                or NoRoomException
                or InsecureServerException
                or TooManyTriesException
                or TimeoutException
                or OperationCanceledException;

    public async Task WaitForPeerAsync(CancellationToken cancellation)
    {
        while (true)
        {
            var message = await ReceiveRelayAsync(cancellation);
            if (message.TryGetProperty("peer", out _))
            {
                return;
            }

            if (!message.TryGetProperty("left", out _))
            {
                throw new InvalidDataException("Unexpected Relay Message");
            }
        }
    }

    public async Task<SecureChannel> VerifyAsync(
        string code,
        bool isHost,
        CancellationToken cancellation
    )
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        limit.CancelAfter(s_handshakeLimit);
        try
        {
            return await Task.Run(
                () =>
                    SecureChannel.AgreeAsync(
                        code,
                        isHost,
                        message => SendBytesAsync(message, limit.Token),
                        async () => Admitted(await ReceiveBytesAsync(limit.Token), isHost)
                    ),
                limit.Token
            );
        }
        catch (Exception exception)
            when (exception is OperationCanceledException or WebSocketException
                && !cancellation.IsCancellationRequested
                && limit.IsCancellationRequested
            )
        {
            throw new TimeoutException("Handshake Timed Out", exception);
        }
    }

    public async Task RefuseAsync(byte[] reason, CancellationToken cancellation)
    {
        await SendBytesAsync(reason, cancellation);
        while (true)
        {
            var (type, message) = await ReceiveMessageAsync(cancellation);
            if (
                type == WebSocketMessageType.Text
                && JsonSerializer.Deserialize<JsonElement>(message).TryGetProperty("left", out _)
            )
            {
                return;
            }
        }
    }

    public async Task<JsonElement> ReceiveAsync(CancellationToken cancellation)
    {
        var channel = _channel ?? throw new InvalidOperationException("Not Linked");
        return JsonSerializer.Deserialize<JsonElement>(
            channel.Open(await ReceiveBytesAsync(cancellation))
        );
    }

    public async Task TrySendAsync(object message, CancellationToken cancellation)
    {
        try
        {
            var channel = _channel ?? throw new InvalidOperationException("Not Linked");
            var plain = JsonSerializer.SerializeToUtf8Bytes(message);
            await _sending.WaitAsync(cancellation);
            try
            {
                await SendBytesAsync(channel.Seal(plain), cancellation);
            }
            finally
            {
                _sending.Release();
            }
        }
        catch (Exception exception)
            when (IsNetworkFailure(exception)
                || exception is ObjectDisposedException or InvalidOperationException
            )
        {
            s_logger.Debug($"Failed To Send: Error={exception.GetType().Name}");
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        try
        {
            if (_socket.State == WebSocketState.Open)
            {
                using var limit = new CancellationTokenSource(GoodbyeLimit);
                await _socket.CloseOutputAsync(
                    WebSocketCloseStatus.NormalClosure,
                    null,
                    limit.Token
                );
                await DrainAsync(limit.Token);
            }
        }
        catch (Exception exception)
            when (exception
                    is WebSocketException
                        or OperationCanceledException
                        or IOException
                        or InvalidOperationException
            ) { }

        _socket.Dispose();
        _channel?.Dispose();
        _sending.Dispose();
        GC.SuppressFinalize(this);
    }

    private static async Task<Peer> OpenAsync(
        Uri server,
        string path,
        Func<Peer, Task> greetAsync,
        CancellationToken cancellation
    )
    {
        var peer = await ConnectAsync(server, path, cancellation);
        try
        {
            await greetAsync(peer);
            return peer;
        }
        catch
        {
            await peer.DisposeAsync();
            throw;
        }
    }

    private static async Task<Peer> ConnectAsync(
        Uri server,
        string path,
        CancellationToken cancellation
    )
    {
        var address = new Uri(AddressOf(server, path));
        var socket = new ClientWebSocket();
        socket.Options.CollectHttpResponseDetails = true;
        socket.Options.KeepAliveInterval = s_keepAlive;
        socket.Options.KeepAliveTimeout = s_keepAlive;
        socket.Options.SetRequestHeader("App-Version", AppInfo.VersionText.TrimStart('v'));
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        limit.CancelAfter(s_connectLimit);
        try
        {
            await socket.ConnectAsync(address, limit.Token);
            return new Peer(socket);
        }
        catch
        {
            var status = socket.HttpStatusCode;
            socket.Dispose();
            Outdated |= status == HttpStatusCode.UpgradeRequired;
            switch (status)
            {
                case HttpStatusCode.NotFound:
                    throw new NoRoomException();
                case HttpStatusCode.TooManyRequests:
                    throw new TooManyTriesException();
                case HttpStatusCode.UpgradeRequired:
                    throw new OutdatedException();
                default:
                    throw;
            }
        }
    }

    private static bool IsNearby(Uri server) =>
        server.IsLoopback
        || (
            IPAddress.TryParse(server.Host, out var address)
            && (
                address.AddressFamily == AddressFamily.InterNetworkV6
                    ? address.IsIPv6UniqueLocal || address.IsIPv6LinkLocal
                    : address.GetAddressBytes()
                        is [10, ..]
                            or [172, >= 16 and <= 31, ..]
                            or [192, 168, ..]
            )
        );

    private static IceServer[] IceOf(JsonElement paired) =>
        !paired.TryGetProperty("peer", out _)
            ? throw new InvalidDataException("Unexpected Relay Message")
        : paired.TryGetProperty("ice", out var servers) && servers.ValueKind == JsonValueKind.Array
            ? servers.Deserialize<IceServer[]>(s_json) ?? []
        : [];

    private static byte[] Admitted(byte[] message, bool isHost) =>
        isHost ? message
        : message.AsSpan().SequenceEqual(Locked) ? throw new RefusedException(locked: true)
        : message.AsSpan().SequenceEqual(Full) ? throw new RefusedException(locked: false)
        : message;

    private async Task ShareKeysAsync(
        SecureChannel channel,
        bool isHost,
        CancellationToken cancellation
    )
    {
        var mine = RandomNumberGenerator.GetBytes(KeyHalf);
        await SendBytesAsync(mine, cancellation);
        var theirs = await ReceiveBytesAsync(cancellation);
        if (theirs.Length != KeyHalf)
        {
            throw new InvalidDataException("Unexpected Link Message");
        }

        _channel = channel.Linked(isHost ? [.. mine, .. theirs] : [.. theirs, .. mine]);
    }

    private async Task<JsonElement> ReceiveRelayAsync(CancellationToken cancellation)
    {
        var (type, message) = await ReceiveMessageAsync(cancellation);
        return type == WebSocketMessageType.Text
            ? JsonSerializer.Deserialize<JsonElement>(message)
            : throw new InvalidDataException("Unexpected Relay Message");
    }

    private async Task<byte[]> ReceiveBytesAsync(CancellationToken cancellation)
    {
        var (type, message) = await ReceiveMessageAsync(cancellation);
        return type == WebSocketMessageType.Binary
            ? message
            : throw new InvalidDataException("Unexpected Relay Message");
    }

    private Task SendBytesAsync(byte[] message, CancellationToken cancellation) =>
        _socket.SendAsync(message, WebSocketMessageType.Binary, true, cancellation);

    private async Task DrainAsync(CancellationToken cancellation)
    {
        var buffer = new byte[256];
        while (_socket.State == WebSocketState.CloseSent)
        {
            if (_receiving is { IsCompleted: false } pending)
            {
                await pending.WaitAsync(cancellation);
            }
            else
            {
                await _socket.ReceiveAsync(buffer, cancellation);
            }
        }
    }

    private async Task<(WebSocketMessageType Type, byte[] Message)> ReceiveMessageAsync(
        CancellationToken cancellation
    )
    {
        var buffer = new byte[LargestMessage];
        var length = 0;
        while (length < buffer.Length)
        {
            var receiving = _socket.ReceiveAsync(buffer.AsMemory(length), cancellation).AsTask();
            _receiving = receiving;
            var result = await receiving;
            if (result.MessageType == WebSocketMessageType.Close)
            {
                throw new RelayClosedException(_socket.CloseStatusDescription);
            }

            length += result.Count;
            if (result.EndOfMessage)
            {
                return (result.MessageType, buffer[..length]);
            }
        }

        throw new InvalidDataException("Message Too Big");
    }
}
