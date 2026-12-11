using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Desktop.Components.Layout;
using LetsPlay.Desktop.Install;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using LetsShared.Desktop.Interop;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Pages;

public partial class Home : IDisposable
{
    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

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

    private async Task UpdateAsync()
    {
        // The Dialog Downloads And Restarts; Unreachable, The Release Page Opens
        if (await Updater.CheckAsync() is { } latest && latest.Version > AppInfo.Version)
        {
            await MainLayout.OfferUpdateAsync(DialogService, Party, latest);
        }
        else
        {
            Explorer.Open(AppInfo.ReleasesPage);
        }
    }

    private void TypeName(string? typed)
    {
        _name = typed;
    }

    private void SaveName()
    {
        // Saved Cleaned, Empty Means Your Windows Name
        _name = PlayerName.Clean(_name);
        (UserSettings.Load() with { Name = _name }).Save();
    }

    private Task HostAsync()
    {
        return Party.HostAsync(JavaScript);
    }

    private async Task JoinAsync()
    {
        await Party.JoinAsync(JavaScript, _typed ?? "");

        // A Burned Or Used Code Is Done, Start The Field Fresh For The Next Party
        if (Party.CodeBurned || Party.State == PartyState.Live)
        {
            _typed = null;
        }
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
