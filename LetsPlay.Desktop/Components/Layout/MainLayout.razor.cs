using System.Windows;
using LetsPlay.Data.Enums;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using LetsShared.Desktop.Components;
using LetsShared.Desktop.Updates;
using LetsShared.Look.Components;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Layout;

public partial class MainLayout : IDisposable
{
    // The Guide, Big For Its Pictures, Short Of Full Screen
    private static readonly DialogOptions s_guideOptions = new()
    {
        MaxWidth = MaxWidth.Large,
        FullWidth = true,
    };

    private static readonly DialogOptions s_statsOptions = new()
    {
        MaxWidth = MaxWidth.Medium,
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

    private bool InGame => Party.Lobby?.Phase == "game";

    // Watchers Have No Vote
    private bool Plays =>
        InGame
        && !Party.Practising
        && Party.Lobby!.Players.Any(player => player.Slot == Party.Lobby.You && !player.Watching);

    private bool Alone => Party.Practising || (Party.Lobby?.Players.Length ?? 0) <= 1;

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
        var changes = await Updater.FindChangesAsync(UserSettings.Load().SeenCommit);
        if (changes is not null)
        {
            (UserSettings.Load() with { SeenCommit = Updater.App.Commit }).Save();
        }

        if (changes is { Count: > 0 })
        {
            await ChangesDialog.ShowAsync(DialogService, changes);
        }
        else if (Updater.IsAfterUpdate)
        {
            // GitHub Unreadable Now: The Update Still Says So
            Party.Say($"Updated to {Updater.App.VersionText}", NoticeLevel.Info);
        }

        // Offered At Start, Never Over A Party
        if (await Updater.CheckAsync() is { } latest && latest.Version > Updater.App.Version)
        {
            s_availableUpdate = latest;
            await InvokeAsync(StateHasChanged);
            if (Party.State == PartyState.Off)
            {
                await InvokeAsync(() => OfferUpdateAsync(DialogService, Party, latest));
            }
        }
    }

    private async Task OfferByHandAsync(ReleaseInfo release)
    {
        // Asked From The Menu, So Offered During A Party Too
        s_availableUpdate = release;
        await OfferUpdateAsync(DialogService, Party, release);
    }

    internal static Task OfferUpdateAsync(IDialogService dialogs, Party party, ReleaseInfo release)
    {
        return UpdateDialog.OfferAsync(dialogs, release, (latest, progress) =>
            InstallAsync(dialogs, party, latest, progress)
        );
    }

    private static async Task<bool> InstallAsync(
        IDialogService dialogs,
        Party party,
        ReleaseInfo release,
        IProgress<(long Received, long Total)> progress
    )
    {
        // Updating Ends The Party, So It Asks First
        if (
            party.State != PartyState.Off
            && !await ConfirmDialog.AskAsync(
                dialogs,
                "Update LetsPlay",
                "Updating restarts LetsPlay and ends the party",
                removes: true
            )
        )
        {
            return false;
        }

        // The Dialog Says Starting Until The New Version Runs
        var path = await Updater.DownloadNewestAsync(release, progress);
        await Updater.LaunchAsync(path);
        (Application.Current.MainWindow as MainWindow)?.EndNow();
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
            _ => Severity.Info,
        };
        _ = InvokeAsync(() => Snackbar.Add(text, severity));
    }

    private async Task<bool> AskLeaveAsync()
    {
        // A Host Alone Sends Nobody Home, So Ends Without Asking
        if (Party.IsHost)
        {
            return Alone
                || await ConfirmDialog.AskAsync(
                    DialogService,
                    "End the Party",
                    "Every friend goes home",
                    removes: true
                );
        }

        // A Friend Between Games Leaves Without Asking
        return !InGame
            || await ConfirmDialog.AskAsync(
                DialogService,
                "Leave the Party",
                "You can rejoin and play on with your score",
                removes: true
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
        if (
            await ConfirmDialog.AskAsync(
                DialogService,
                "Back to Lobby",
                "The game ends for everyone"
            )
        )
        {
            await Party.BackToLobbyAsync();
        }
    }

    private Task PauseAsync()
    {
        return Party.VoteAsync("pause");
    }

    private Task EndGameAsync()
    {
        return Party.VoteAsync("end");
    }

    private Task PauseNowAsync()
    {
        return Party.ForceAsync("pause");
    }

    private Task EndGameNowAsync()
    {
        return Party.ForceAsync("end");
    }

    private Task FullScreenAsync()
    {
        return JavaScript.CallAsync("letsPlay.fullScreen");
    }

    private async Task ShowGuideAsync()
    {
        await DialogService.ShowAsync<GuideDialog>((string?)null, s_guideOptions);
    }

    private async Task ShowStatsAsync()
    {
        await DialogService.ShowAsync<StatsDialog>((string?)null, s_statsOptions);
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        Party.Said -= OnSaid;
        AskToLeave = null;
        GC.SuppressFinalize(this);
    }
}
