using System.Security.Cryptography;
using System.Text;
using NLog;

namespace LetsPlay.Services.Session;

public static class OwnerKey
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();
    private static readonly string s_home = Environment.GetFolderPath(
        Environment.SpecialFolder.UserProfile
    );

    // On The Owner's PCs Only, By Hand Or iCloud
    private static readonly string[] s_paths =
    [
        Path.Combine(s_home, ".letsplay", "owner.pem"),
        Path.Combine(s_home, "iCloudDrive", "Backup", "Random", "LetsPlay-Owner.pem"),
    ];

    public static bool IsHere => s_paths.Any(File.Exists);

    // Off The Window's Thread, iCloud May Fetch It First
    public static Task<string?> SignAsync(string challenge)
    {
        return Task.Run(() =>
        {
            try
            {
                // Signs LetsPlay's Own Challenges, Nothing Else
                if (
                    !challenge.StartsWith("LetsPlay Owner|", StringComparison.Ordinal)
                    || challenge.Length > 200
                    || s_paths.FirstOrDefault(File.Exists) is not { } path
                )
                {
                    return null;
                }

                using var key = ECDsa.Create();
                key.ImportFromPem(File.ReadAllText(path));
                return Convert.ToBase64String(
                    key.SignData(Encoding.UTF8.GetBytes(challenge), HashAlgorithmName.SHA256)
                );
            }
            catch (Exception exception)
                when (exception
                        is IOException
                            or UnauthorizedAccessException
                            or CryptographicException
                            or ArgumentException
                )
            {
                s_logger.Warn($"Failed To Sign As The Owner: Error={exception.GetType().Name}");
                return null;
            }
        });
    }
}
