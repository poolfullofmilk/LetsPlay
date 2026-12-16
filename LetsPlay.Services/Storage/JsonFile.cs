using System.Text.Json;
using NLog;

namespace LetsPlay.Services.Storage;

internal static class JsonFile
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly JsonSerializerOptions s_json = new() { WriteIndented = true };

    public static T? Load<T>(string path)
        where T : class
    {
        try
        {
            return File.Exists(path) ? JsonSerializer.Deserialize<T>(File.ReadAllText(path)) : null;
        }
        catch (Exception exception) when (exception is JsonException || IsDiskFailure(exception))
        {
            Log("Read", path, exception);
            KeepDamaged(path);
            return null;
        }
    }

    public static void Save<T>(string path, T value)
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            var temporary = path + ".tmp";
            File.WriteAllText(temporary, JsonSerializer.Serialize(value, s_json));
            File.Move(temporary, path, overwrite: true);
        }
        catch (Exception exception) when (IsDiskFailure(exception))
        {
            Log("Save", path, exception);
        }
    }

    private static void KeepDamaged(string path)
    {
        try
        {
            File.Copy(path, $"{path}.{DateTime.Now:yyyyMMddHHmmss}.damaged");
        }
        catch (Exception exception) when (IsDiskFailure(exception))
        {
            Log("Keep The Damaged", path, exception);
        }
    }

    private static bool IsDiskFailure(Exception exception)
    {
        return exception is IOException or UnauthorizedAccessException;
    }

    private static void Log(string what, string path, Exception exception)
    {
        s_logger.Warn(
            $"Failed To {what} {Path.GetFileName(path)}: Error={exception.GetType().Name}"
        );
    }
}
