using Microsoft.JSInterop;
using Microsoft.JSInterop.Infrastructure;
using NLog;

namespace LetsPlay.Services.Session;

public static class PageScript
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    public static Task CallAsync(this IJSRuntime page, string function, params object?[] arguments)
    {
        return page.AskAsync<IJSVoidResult>(function, arguments);
    }

    public static async Task<TResult?> AskAsync<TResult>(
        this IJSRuntime page,
        string function,
        params object?[] arguments
    )
    {
        try
        {
            return await page.InvokeAsync<TResult>(function, arguments);
        }
        catch (Exception exception)
            when (exception
                    is JSException
                        or JSDisconnectedException
                        or TaskCanceledException
                        or InvalidOperationException
                        or ObjectDisposedException
            )
        {
            s_logger.Warn($"Failed To Call {function}: Error={exception.GetType().Name}");
            return default;
        }
    }
}
