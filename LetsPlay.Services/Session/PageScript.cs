using Microsoft.JSInterop;
using NLog;

namespace LetsPlay.Services.Session;

public static class PageScript
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    public static async Task CallAsync(
        this IJSRuntime javaScript,
        string function,
        params object?[] arguments
    )
    {
        try
        {
            await javaScript.InvokeVoidAsync(function, arguments);
        }
        catch (JSDisconnectedException)
        {
            // The Window Is Closing, Its Page Goes With It
        }
        catch (Exception exception)
            when (exception
                    is JSException
                        or TaskCanceledException
                        or InvalidOperationException
                        or ObjectDisposedException
            )
        {
            // A Failing Page Never Stops A Party From Ending
            s_logger.Warn($"Failed To Call {function}, {exception.GetType().Name}");
        }
    }
}
