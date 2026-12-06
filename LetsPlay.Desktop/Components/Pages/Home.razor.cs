using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;

namespace LetsPlay.Desktop.Components.Pages;

public partial class Home : IDisposable
{
    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private string? _name;
    private string? _typed;

    private bool InGame => Party.Lobby?.Phase == "game";

    private bool Joining => Party.State == PartyState.Joining;

    protected override void OnInitialized()
    {
        _name = UserSettings.Load().Name;
        Party.Changed += OnChanged;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(StateHasChanged);
    }

    private void SetName(string? typed)
    {
        // Saved Cleaned, Empty Means Your Windows Name
        _name = PlayerName.Clean(typed);
        (UserSettings.Load() with { Name = _name }).Save();
    }

    private Task HostAsync()
    {
        return Party.HostAsync(JavaScript);
    }

    private Task JoinAsync()
    {
        return Party.JoinAsync(JavaScript, _typed ?? "");
    }

    private Task JoinOnEnterAsync(KeyboardEventArgs key)
    {
        return key.Key == "Enter" ? JoinAsync() : Task.CompletedTask;
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        GC.SuppressFinalize(this);
    }
}
