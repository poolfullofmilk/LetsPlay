using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Pages;

public partial class Home
{
    private string? _name;
    private string? _typed;

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

    private bool CanRejoin => _typed is not null && _typed == Party.RejoinCode;

    private bool Joining => Party.State == PartyState.Joining;

    private bool ShowsLobby => !Party.InGame && !Party.Practising;

    protected override void OnInitialized()
    {
        base.OnInitialized();
        _name = UserSettings.Load().Name;
        _typed = Party.RejoinCode;
    }

    protected override void OnChanged()
    {
        _typed = Party.State switch
        {
            PartyState.Live => null,
            PartyState.Off => _typed ?? Party.RejoinCode,
            _ => _typed,
        };
        base.OnChanged();
    }

    private void SaveName()
    {
        _name = PlayerName.Clean(_name);
        UserSettings.Update(settings => settings with { Name = _name });
    }

    private async Task JoinAsync()
    {
        await Party.JoinAsync(JavaScript, _typed ?? "");
        if (Party.CodeBurned)
        {
            _typed = null;
        }
    }

    private Task JoinOnEnterAsync(KeyboardEventArgs key) =>
        key.Key == "Enter" ? JoinAsync() : Task.CompletedTask;
}
