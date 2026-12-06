using System.Buffers.Binary;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using Org.BouncyCastle.Crypto;
using Org.BouncyCastle.Crypto.Agreement.JPake;
using Org.BouncyCastle.Utilities;
using BigInteger = Org.BouncyCastle.Math.BigInteger;

namespace LetsPlay.Services.Session;

public sealed class WrongCodeException(Exception inner) : Exception("Wrong Code", inner);

public sealed class SecureChannel : IDisposable
{
    private const int TagSize = 16;

    private readonly AesGcm _sender;
    private readonly AesGcm _receiver;
    private readonly byte[] _linkSecret;
    private readonly bool _isHost;
    private ulong _sent;
    private ulong _received;

    private SecureChannel(ReadOnlySpan<byte> keys, byte[] linkSecret, bool isHost)
    {
        // First 32 Bytes Seal Host To Friend, Next 32 Back
        _sender = new AesGcm(isHost ? keys[..32] : keys[32..64], TagSize);
        _receiver = new AesGcm(isHost ? keys[32..64] : keys[..32], TagSize);
        (_linkSecret, _isHost) = (linkSecret, isHost);
        LinkId = Convert.ToHexStringLower(
            HKDF.DeriveKey(
                HashAlgorithmName.SHA256,
                linkSecret,
                32,
                [],
                "LetsPlay v1 Link Id"u8.ToArray()
            )
        );
    }

    // Where Both Meet On The Relay, Unknown To Anyone Else
    public string LinkId { get; }

    public static async Task<SecureChannel> AgreeAsync(
        string code,
        bool isHost,
        Func<byte[], Task> send,
        Func<Task<byte[]>> receive
    )
    {
        // J-PAKE Gives The Relay One Live Guess, Never Offline
        var participant = new JPakeParticipant(
            isHost ? "host" : "friend",
            code.ToCharArray(),
            JPakePrimeOrderGroups.NIST_3072
        );
        try
        {
            var first = participant.CreateRound1PayloadToSend();
            await send(
                Encode(
                    first.ParticipantId,
                    [
                        first.Gx1,
                        first.Gx2,
                        .. first.KnowledgeProofForX1,
                        .. first.KnowledgeProofForX2,
                    ]
                )
            );
            var (firstId, firstValues) = Decode(await receive(), 6);
            participant.ValidateRound1PayloadReceived(
                new JPakeRound1Payload(
                    firstId,
                    firstValues[0],
                    firstValues[1],
                    firstValues[2..4],
                    firstValues[4..6]
                )
            );

            var second = participant.CreateRound2PayloadToSend();
            await send(Encode(second.ParticipantId, [second.A, .. second.KnowledgeProofForX2s]));
            var (secondId, secondValues) = Decode(await receive(), 3);
            participant.ValidateRound2PayloadReceived(
                new JPakeRound2Payload(secondId, secondValues[0], secondValues[1..3])
            );

            // Only This Round Tells A Wrong Code Apart
            var keyingMaterial = participant.CalculateKeyingMaterial();
            var third = participant.CreateRound3PayloadToSend(keyingMaterial);
            await send(Encode(third.ParticipantId, [third.MacTag]));
            var (thirdId, thirdValues) = Decode(await receive(), 1);
            participant.ValidateRound3PayloadReceived(
                new JPakeRound3Payload(thirdId, thirdValues[0]),
                keyingMaterial
            );

            // One Key Each Way, Then Each Link's Starting Secret
            var keys = HKDF.DeriveKey(
                HashAlgorithmName.SHA256,
                BigIntegers.AsUnsignedByteArray(384, keyingMaterial),
                96,
                [],
                "LetsPlay v1"u8.ToArray()
            );
            return new SecureChannel(keys.AsSpan(0, 64), keys[64..], isHost);
        }
        catch (Exception exception)
            when (exception
                    is CryptoException
                        or InvalidOperationException
                        or FormatException
                        or JsonException
                        or ArgumentException
                        or IndexOutOfRangeException
            )
        {
            throw new WrongCodeException(exception);
        }
    }

    public SecureChannel Linked(byte[] nonces)
    {
        // Both Random Halves Salt Fresh Keys, Counters Start Again
        var keys = HKDF.DeriveKey(
            HashAlgorithmName.SHA256,
            _linkSecret,
            64,
            nonces,
            "LetsPlay v1 Link"u8.ToArray()
        );
        return new SecureChannel(keys, _linkSecret, _isHost);
    }

    public byte[] Seal(ReadOnlySpan<byte> plain)
    {
        // Counted Nonces, The Callers Send In The Order They Seal
        var sealedBytes = new byte[plain.Length + TagSize];
        _sender.Encrypt(
            NonceOf(_sent++),
            plain,
            sealedBytes.AsSpan(0, plain.Length),
            sealedBytes.AsSpan(plain.Length)
        );
        return sealedBytes;
    }

    public byte[] Open(ReadOnlySpan<byte> sealedBytes)
    {
        // A Replayed, Dropped Or Changed Message Fails Here
        if (sealedBytes.Length < TagSize)
        {
            throw new AuthenticationTagMismatchException();
        }

        var plain = new byte[sealedBytes.Length - TagSize];
        _receiver.Decrypt(
            NonceOf(_received),
            sealedBytes[..plain.Length],
            sealedBytes[plain.Length..],
            plain
        );
        _received++;
        return plain;
    }

    public void Dispose()
    {
        _sender.Dispose();
        _receiver.Dispose();
    }

    private static byte[] NonceOf(ulong counter)
    {
        var nonce = new byte[12];
        BinaryPrimitives.WriteUInt64BigEndian(nonce.AsSpan(4), counter);
        return nonce;
    }

    private static byte[] Encode(string participant, BigInteger[] values)
    {
        // Signed Bytes Both Ways, A Mac Tag Can Be Negative
        return JsonSerializer.SerializeToUtf8Bytes(
            new[] { participant }.Concat(
                values.Select(value => Convert.ToBase64String(value.ToByteArray()))
            )
        );
    }

    private static (string Participant, BigInteger[] Values) Decode(byte[] message, int count)
    {
        var parts = JsonSerializer.Deserialize<string[]>(message) ?? [];
        if (parts.Length != count + 1)
        {
            throw new FormatException("Unexpected Handshake Message");
        }

        return (
            parts[0],
            [.. parts[1..].Select(part => new BigInteger(Convert.FromBase64String(part)))]
        );
    }

    [Conditional("DEBUG")]
    public static void SelfTest()
    {
        // Never From A Static Constructor, Its Two Sides Would Deadlock
        Debug.Assert(SelfTestPasses(), "SecureChannel Self Test Failed");
    }

    private static bool SelfTestPasses()
    {
        // The Same Code Talks, A Wrong One Fails Both Sides
        var (host, friend) = Pair("482913275", "482913275").GetAwaiter().GetResult();
        var hello = "hello"u8.ToArray();
        var talks =
            host is not null
            && friend is not null
            && friend.Open(host.Seal(hello)).AsSpan().SequenceEqual(hello)
            && host.Open(friend.Seal(hello)).AsSpan().SequenceEqual(hello);
        var replayRefused = false;
        if (host is not null && friend is not null)
        {
            var message = host.Seal(hello);
            friend.Open(message);
            try
            {
                friend.Open(message);
            }
            catch (AuthenticationTagMismatchException)
            {
                replayRefused = true;
            }
        }

        // Each Link Meets Under One Id, Talking Under New Keys
        var nonces = RandomNumberGenerator.GetBytes(64);
        var linked =
            host is not null
            && friend is not null
            && host.LinkId == friend.LinkId
            && host.Linked(nonces) is var back
            && friend.Linked(nonces) is var forth
            && forth.Open(back.Seal(hello)).AsSpan().SequenceEqual(hello)
            && back.Open(forth.Seal(hello)).AsSpan().SequenceEqual(hello);
        var (wrongHost, wrongFriend) = Pair("482913275", "482913276").GetAwaiter().GetResult();
        return talks && replayRefused && linked && wrongHost is null && wrongFriend is null;
    }

    private static async Task<(SecureChannel? Host, SecureChannel? Friend)> Pair(
        string hostCode,
        string friendCode
    )
    {
        var toFriend = System.Threading.Channels.Channel.CreateUnbounded<byte[]>();
        var toHost = System.Threading.Channels.Channel.CreateUnbounded<byte[]>();
        var host = Try(
            AgreeAsync(
                hostCode,
                true,
                message => toFriend.Writer.WriteAsync(message).AsTask(),
                () => toHost.Reader.ReadAsync().AsTask()
            )
        );
        var friend = Try(
            AgreeAsync(
                friendCode,
                false,
                message => toHost.Writer.WriteAsync(message).AsTask(),
                () => toFriend.Reader.ReadAsync().AsTask()
            )
        );
        return (await host, await friend);

        static async Task<SecureChannel?> Try(Task<SecureChannel> agreeing)
        {
            try
            {
                return await agreeing;
            }
            catch (WrongCodeException)
            {
                return null;
            }
        }
    }
}
