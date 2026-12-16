namespace LetsPlay.Services.Session;

public sealed class NoRoomException() : Exception("No Room");

public sealed class RelayClosedException(string? reason) : Exception($"Relay Closed {reason}");

public sealed class InsecureServerException() : Exception("Insecure Server");

public sealed class TooManyTriesException() : Exception("Too Many Tries");

public sealed class OutdatedException() : Exception("Outdated");

public sealed class WrongCodeException(Exception inner) : Exception("Wrong Code", inner);

public sealed class RefusedException(bool locked) : Exception(locked ? "Locked" : "Full")
{
    public bool Locked => locked;
}
