using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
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

    // The Code Of The Party They Were In
    private bool CanRejoin => _typed is not null && _typed == Party.RejoinCode;

    private bool Joining => Party.State == PartyState.Joining;

    protected override void OnInitialized()
    {
        _name = UserSettings.Load().Name;
        _typed = Party.RejoinCode;
        Party.Changed += OnChanged;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(() =>
        {
            // Cleared Once In, Back When They Can Rejoin
            _typed = Party.State switch
            {
                PartyState.Live => null,
                PartyState.Off => _typed ?? Party.RejoinCode,
                _ => _typed,
            };
            StateHasChanged();
        });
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

        // A Burned Code Is Done
        if (Party.CodeBurned)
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
