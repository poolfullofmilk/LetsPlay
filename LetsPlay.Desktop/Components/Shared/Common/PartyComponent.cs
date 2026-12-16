using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;

namespace LetsPlay.Desktop.Components.Shared.Common;

public abstract class PartyComponent : ComponentBase, IDisposable
{
    [Inject]
    public required Party Party { get; set; }

    protected bool InGame => Party.Lobby is { InGame: true };

    public void Dispose()
    {
        Party.Changed -= Refresh;
        GC.SuppressFinalize(this);
    }

    protected override void OnInitialized() => Party.Changed += Refresh;

    protected virtual void OnChanged() => StateHasChanged();

    private void Refresh() => _ = InvokeAsync(OnChanged);
}
