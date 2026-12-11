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
    // Every Dialog Shares One Width But About
    private static readonly DialogOptions s_dialogOptions = new()
    {
        MaxWidth = MaxWidth.ExtraSmall,
        FullWidth = true,
    };

    // But The Guide, Big Enough For Its Pictures, Still Short Of Full Screen
    private static readonly DialogOptions s_guideOptions = new()
    {
        MaxWidth = MaxWidth.Large,
        FullWidth = true,
    };

    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

    [Inject]
    public required ISnackbar Snackbar { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    // Once A Run, Not Again When The Page Reloads
    private static bool s_started;

    // Found Once A Run, Kept Through A Reload
    private static ReleaseInfo? s_availableUpdate;

    // One Update Dialog At A Time, Whoever Offers It
    private static bool s_offering;

    private SelfHealingBoundary? _errorBoundary;
    private MudMenu? _moreMenu;
    private bool _checking;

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
    }

    protected override void OnAfterRender(bool firstRender)
    {
        // The Page Showed: What Changed And The Update Check, And The Exe A Failed Update Would Hand Back To Can Go
        if (!firstRender || s_started)
        {
            return;
        }

        s_started = true;
        _ = StartUpdatesAsync();
        _ = Task.Run(Updater.DeleteOtherVersions);
    }

    private async Task StartUpdatesAsync()
    {
        // What Changed Shows First And Once, The Offer Of A Newer Release After It Closes
        if (!await ShowChangesAsync() && Updater.IsAfterUpdate)
        {
            // GitHub Unreadable Now: The Update Still Says So
            Party.Say($"Updated to {AppInfo.VersionText}", NoticeLevel.Info);
        }

        await CheckForUpdatesAsync(false);
    }

    private async Task<bool> ShowChangesAsync()
    {
        var settings = UserSettings.Load();
        if (
            !Updater.CanInstall
            || AppInfo.Commit is not { } commit
            || settings.SeenCommit == commit
        )
        {
            return false;
        }

        // v1.0.4 Kept No Record, So An Update From It Lists This Build Alone; A First Install Lists Nothing
        var from = settings.SeenCommit ?? (Updater.IsAfterUpdate ? commit + "^" : null);
        if (await Updater.ChangesAsync(from, commit) is not { } changes)
        {
            // Unreadable Now, The Next Start Asks Again
            return false;
        }

        (UserSettings.Load() with { SeenCommit = commit }).Save();
        if (changes.Count == 0)
        {
            return false;
        }

        var shown = await DialogService.ShowAsync<ChangesDialog>(
            (string?)null,
            new DialogParameters<ChangesDialog> { { dialog => dialog.Changes, changes } },
            s_dialogOptions
        );
        await shown.Result;
        return true;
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
            NoticeLevel.Success => Severity.Success,
            _ => Severity.Info,
        };
        _ = InvokeAsync(() => Snackbar.Add(text, severity));
    }

    private Task OpenMoreAsync()
    {
        // A MudBlazor Button Keeps Its Press From The Activator
        return _moreMenu?.ToggleMenuAsync(EventArgs.Empty) ?? Task.CompletedTask;
    }

    // Shared With Dialogs That Ask Too, Like Update Now During A Party
    internal static async Task<bool> ConfirmAsync(
        IDialogService dialogs,
        string title,
        string text,
        bool ends = false
    )
    {
        var dialog = await dialogs.ShowAsync<ConfirmDialog>(
            (string?)null,
            new DialogParameters<ConfirmDialog>
            {
                { shown => shown.Title, title },
                { shown => shown.Text, text },
                { shown => shown.Ends, ends },
            },
            s_dialogOptions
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
                    DialogService,
                    "End the Party",
                    "This sends every friend home",
                    ends: true
                );
        }

        // A Friend Between Games Leaves Without Asking
        return !InGame
            || await ConfirmAsync(
                DialogService,
                "Leave the Party",
                "You lose your seat and score",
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
        if (await ConfirmAsync(DialogService, "Back to Lobby", "The game ends for everyone"))
        {
            await Party.BackToLobbyAsync();
        }
    }

    private Task FullScreenAsync()
    {
        return JavaScript.CallAsync("letsPlay.fullScreen");
    }

    private async Task CheckForUpdatesAsync(bool asked)
    {
        // Offline It Waits, More Spins And Ignores Another Press
        if (_checking)
        {
            return;
        }

        _checking = asked;
        ReleaseInfo? latest;
        try
        {
            latest = await Updater.CheckAsync();
        }
        finally
        {
            _checking = false;
        }

        // At Every Start And From The Menu; A Newer Release Is Offered, Never Over A Party
        if (latest is not null && latest.Version > AppInfo.Version)
        {
            s_availableUpdate = latest;
            await InvokeAsync(StateHasChanged);
            if (asked || Party.State == PartyState.Off)
            {
                await InvokeAsync(() => OfferUpdateAsync(DialogService, latest));
            }
        }
        else if (asked)
        {
            Party.Say(
                latest is null
                    ? "Could not check for updates right now"
                    : $"LetsPlay {AppInfo.VersionText} is the latest version",
                latest is null ? NoticeLevel.Warning : NoticeLevel.Success
            );
        }
    }

    internal static async Task OfferUpdateAsync(IDialogService dialogs, ReleaseInfo release)
    {
        if (s_offering)
        {
            return;
        }

        s_offering = true;
        try
        {
            var shown = await dialogs.ShowAsync<UpdateDialog>(
                (string?)null,
                new DialogParameters<UpdateDialog> { { dialog => dialog.Release, release } },
                s_dialogOptions
            );
            await shown.Result;
        }
        finally
        {
            s_offering = false;
        }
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

    private async Task ShowGuideAsync()
    {
        await DialogService.ShowAsync<GuideDialog>((string?)null, s_guideOptions);
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        Party.Said -= OnSaid;
        AskToLeave = null;
        GC.SuppressFinalize(this);
    }
}
