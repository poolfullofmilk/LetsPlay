using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Desktop.Interop;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Layout;

public partial class MainLayout : IDisposable
{
    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

    [Inject]
    public required ISnackbar Snackbar { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private SelfHealingBoundary? _errorBoundary;
    private MudMenu? _moreMenu;

    private bool InGame => Party.Lobby?.Phase == "game";

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
        Party.Said += OnSaid;
    }

    private void OnChanged()
    {
        _ = InvokeAsync(StateHasChanged);
    }

    private void OnSaid(string text, NoticeLevel level)
    {
        var severity = level switch
        {
            NoticeLevel.Warning => Severity.Warning,
            NoticeLevel.Error => Severity.Error,
            _ => Severity.Info,
        };
        _ = InvokeAsync(() => Snackbar.Add(text, severity));
    }

    private Task OpenMoreAsync()
    {
        // A MudBlazor Button Keeps Its Press From The Activator
        return _moreMenu?.ToggleMenuAsync(EventArgs.Empty) ?? Task.CompletedTask;
    }

    private Task CopyAsync(string code)
    {
        return JavaScript.CallAsync("letsPlay.copy", code);
    }

    private async Task<bool> ConfirmAsync(string title, string text, string yes)
    {
        var dialog = await DialogService.ShowAsync<ConfirmDialog>(
            (string?)null,
            new DialogParameters<ConfirmDialog>
            {
                { shown => shown.Title, title },
                { shown => shown.Text, text },
                { shown => shown.Yes, yes },
            },
            new DialogOptions { MaxWidth = MaxWidth.ExtraSmall, FullWidth = true }
        );
        return (await dialog.Result)?.Canceled == false;
    }

    private async Task LeaveAsync()
    {
        // A Friend Between Games Leaves Without Asking
        if (Party.IsHost)
        {
            if (await ConfirmAsync("End The Party", "This Sends Every Friend Home", "End Party"))
            {
                await Party.LeaveAsync();
            }
        }
        else if (
            !InGame
            || await ConfirmAsync("Leave The Party", "You Lose Your Seat And Score", "Leave Party")
        )
        {
            await Party.LeaveAsync();
        }
    }

    private async Task BackToLobbyAsync()
    {
        if (await ConfirmAsync("Back To Lobby", "The Game Ends For Everyone", "Back To Lobby"))
        {
            await Party.BackToLobbyAsync();
        }
    }

    private Task FullScreenAsync()
    {
        return JavaScript.CallAsync("letsPlay.fullScreen");
    }

    private static void OpenLogs()
    {
        Explorer.OpenFolder(AppInfo.LogsDirectory);
    }

    private async Task ShowAboutAsync()
    {
        await DialogService.ShowAsync<AboutDialog>(
            (string?)null,
            new DialogOptions { MaxWidth = MaxWidth.Small, FullWidth = true }
        );
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        Party.Said -= OnSaid;
        GC.SuppressFinalize(this);
    }
}
