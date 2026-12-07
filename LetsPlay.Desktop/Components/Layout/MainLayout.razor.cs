using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Desktop.Install;
using LetsPlay.Desktop.Interop;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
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

    private bool Alone => (Party.Lobby?.Players.Length ?? 0) <= 1;

    // Closing The Window Asks Too, Here Where Dialogs Show
    internal static Func<Task<bool>>? AskToLeave { get; private set; }

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
        Party.Said += OnSaid;
        AskToLeave = AskLeaveAsync;

        // Only A Reloaded Page Starts With A Party On
        _ = Party.EndAfterReloadAsync();
        _ = StartUpdatesAsync();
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

    private async Task<bool> ConfirmAsync(string title, string text, string yes, bool ends = false)
    {
        var dialog = await DialogService.ShowAsync<ConfirmDialog>(
            (string?)null,
            new DialogParameters<ConfirmDialog>
            {
                { shown => shown.Title, title },
                { shown => shown.Text, text },
                { shown => shown.Yes, yes },
                { shown => shown.Ends, ends },
            },
            new DialogOptions { MaxWidth = MaxWidth.ExtraSmall, FullWidth = true }
        );
        return (await dialog.Result)?.Canceled == false;
    }

    private async Task<bool> AskLeaveAsync()
    {
        // A Host Alone Sends Nobody Home, So Ends Without Asking
        if (Party.IsHost)
        {
            return Alone
                || await ConfirmAsync(
                    "End The Party",
                    "This sends every friend home",
                    "End Party",
                    ends: true
                );
        }

        // A Friend Between Games Leaves Without Asking
        return !InGame
            || await ConfirmAsync(
                "Leave The Party",
                "You lose your seat and score",
                "Leave Party",
                ends: true
            );
    }

    private async Task LeaveAsync()
    {
        if (await AskLeaveAsync())
        {
            await Party.LeaveAsync();
        }
    }

    private async Task BackToLobbyAsync()
    {
        if (await ConfirmAsync("Back To Lobby", "The game ends for everyone", "Back To Lobby"))
        {
            await Party.BackToLobbyAsync();
        }
    }

    private Task FullScreenAsync()
    {
        return JavaScript.CallAsync("letsPlay.fullScreen");
    }

    private async Task StartUpdatesAsync()
    {
        // What Changed Shows First And Once, The Offer Of A Newer Release After It Closes
        var settings = UserSettings.Load();
        if (
            Updater.CanInstall
            && AppInfo.Commit is { } commit
            && settings.SeenCommit != commit
            && await Updater.ChangesAsync(settings.SeenCommit, commit) is { } changes
        )
        {
            // Unreadable Now, The Next Start Asks Again; A First Install Has Nothing To List
            (UserSettings.Load() with { SeenCommit = commit }).Save();
            if (changes.Count > 0)
            {
                var shown = await DialogService.ShowAsync<ChangesDialog>(
                    (string?)null,
                    new DialogParameters<ChangesDialog> { { dialog => dialog.Changes, changes } },
                    new DialogOptions { MaxWidth = MaxWidth.ExtraSmall, FullWidth = true }
                );
                await shown.Result;
            }
        }

        await CheckForUpdatesAsync(false);
    }

    private async Task CheckForUpdatesAsync(bool asked)
    {
        // At Every Start And From The Menu; A Newer Release Is Offered, Never Over A Party
        var latest = await Updater.CheckAsync();
        if (latest is not null && latest.Version > AppInfo.Version)
        {
            if (asked || Party.State == PartyState.Off)
            {
                await InvokeAsync(() => OfferUpdateAsync(DialogService, latest));
            }
        }
        else if (asked)
        {
            Party.Say(
                latest is null ? "Could not check for updates" : "LetsPlay is up to date",
                latest is null ? NoticeLevel.Warning : NoticeLevel.Info
            );
        }
    }

    internal static Task OfferUpdateAsync(IDialogService dialogs, ReleaseInfo release)
    {
        return dialogs.ShowAsync<UpdateDialog>(
            (string?)null,
            new DialogParameters<UpdateDialog> { { shown => shown.Release, release } },
            new DialogOptions { MaxWidth = MaxWidth.ExtraSmall, FullWidth = true }
        );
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
        AskToLeave = null;
        GC.SuppressFinalize(this);
    }
}
