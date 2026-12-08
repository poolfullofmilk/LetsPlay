using Microsoft.AspNetCore.Components.Web;
using NLog;

namespace LetsPlay.Desktop.Components.Layout;

public sealed class SelfHealingBoundary : ErrorBoundary
{
    // A Page Failing Again This Soon Shows Its Panel
    private static readonly TimeSpan s_quietGap = TimeSpan.FromSeconds(10);
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    private DateTime _lastHealed;

    protected override Task OnErrorAsync(Exception exception)
    {
        s_logger.Error(exception, "Failed In A Page");
        if (DateTime.UtcNow - _lastHealed < s_quietGap)
        {
            return Task.CompletedTask;
        }

        // The One Page Again, Once The Boundary Holds The Error
        _lastHealed = DateTime.UtcNow;
        _ = InvokeAsync(async () =>
        {
            await Task.Yield();
            Recover();
        });
        return Task.CompletedTask;
    }
}
