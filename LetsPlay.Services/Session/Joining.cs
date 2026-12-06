using LetsPlay.Data.Helpers;

namespace LetsPlay.Services.Session;

public static class Joining
{
    public static async Task<SecureChannel> ProveAsync(
        Uri server,
        string typed,
        CancellationToken cancellation
    )
    {
        // The Room Finds The Host, The Rest Proves It
        var room = PartyCode.RoomOf(typed) ?? throw new FormatException("Not A Code");
        await using var peer = await Peer.JoinAsync(server, room, cancellation);
        return await peer.VerifyAsync(PartyCode.Digits(typed), isHost: false, cancellation);
    }
}
