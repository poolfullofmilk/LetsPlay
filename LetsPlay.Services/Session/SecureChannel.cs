using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Org.BouncyCastle.Crypto;
using Org.BouncyCastle.Crypto.Agreement.JPake;
using Org.BouncyCastle.Utilities;
using BigInteger = Org.BouncyCastle.Math.BigInteger;

namespace LetsPlay.Services.Session;

public sealed class SecureChannel : IDisposable
{
    private const int TagSize = 16;
    private const int KeySize = 32;
    private const int AgreedSize = 384;

    private readonly AesGcm _sender;
    private readonly AesGcm _receiver;
    private readonly byte[] _linkSecret;
    private readonly bool _isHost;
    private ulong _sent;
    private ulong _received;

    private SecureChannel(byte[] keys, byte[] linkSecret, bool isHost)
    {
        var hostToFriend = keys.AsSpan(0, KeySize);
        var friendToHost = keys.AsSpan(KeySize, KeySize);
        _sender = new AesGcm(isHost ? hostToFriend : friendToHost, TagSize);
        _receiver = new AesGcm(isHost ? friendToHost : hostToFriend, TagSize);
        (_linkSecret, _isHost) = (linkSecret, isHost);
        LinkId = Convert.ToHexStringLower(Derive(linkSecret, KeySize, [], "LetsPlay v1 Link Id"));
    }

    public string LinkId { get; }

    public static async Task<SecureChannel> AgreeAsync(
        string code,
        bool isHost,
        Func<byte[], Task> send,
        Func<Task<byte[]>> receive
    )
    {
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

            // Never skip round 3: only here does a wrong code show
            var keyingMaterial = participant.CalculateKeyingMaterial();
            var third = participant.CreateRound3PayloadToSend(keyingMaterial);
            await send(Encode(third.ParticipantId, [third.MacTag]));
            var (thirdId, thirdValues) = Decode(await receive(), 1);
            participant.ValidateRound3PayloadReceived(
                new JPakeRound3Payload(thirdId, thirdValues[0]),
                keyingMaterial
            );

            var agreed = BigIntegers.AsUnsignedByteArray(AgreedSize, keyingMaterial);
            var keys = Derive(agreed, 3 * KeySize, [], "LetsPlay v1");
            return new SecureChannel(keys, keys[(2 * KeySize)..], isHost);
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

    public static SecureChannel? FromKey(string key, bool isHost)
    {
        var secret = new byte[KeySize];
        if (!Convert.TryFromBase64String(key, secret, out var size) || size != KeySize)
        {
            return null;
        }

        var keys = Derive(secret, 3 * KeySize, [], "LetsPlay v1 Next Host");
        return new SecureChannel(keys, keys[(2 * KeySize)..], isHost);
    }

    public SecureChannel Linked(byte[] nonces) =>
        new(Derive(_linkSecret, 2 * KeySize, nonces, "LetsPlay v1 Link"), _linkSecret, _isHost);

    public byte[] Seal(ReadOnlySpan<byte> plain)
    {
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

    private static byte[] Derive(byte[] secret, int size, byte[] salt, string purpose) =>
        HKDF.DeriveKey(
            HashAlgorithmName.SHA256,
            secret,
            size,
            salt,
            Encoding.UTF8.GetBytes(purpose)
        );

    private static byte[] NonceOf(ulong counter)
    {
        var nonce = new byte[12];
        BinaryPrimitives.WriteUInt64BigEndian(nonce.AsSpan(4), counter);
        return nonce;
    }

    private static byte[] Encode(string participant, BigInteger[] values) =>
        JsonSerializer.SerializeToUtf8Bytes<string[]>([
            participant,
            .. values.Select(value => Convert.ToBase64String(value.ToByteArray())),
        ]);

    private static (string Participant, BigInteger[] Values) Decode(byte[] message, int count)
    {
        var parts = JsonSerializer.Deserialize<string[]>(message) ?? [];
        return parts.Length == count + 1
            ? (
                parts[0],
                [.. parts[1..].Select(part => new BigInteger(Convert.FromBase64String(part)))]
            )
            : throw new FormatException("Unexpected Handshake Message");
    }
}
