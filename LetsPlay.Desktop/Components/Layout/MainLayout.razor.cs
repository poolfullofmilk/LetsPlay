using System.ComponentModel;
using System.Net.Http;
using System.Windows;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Desktop.Install;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using LetsShared.Desktop.Components;
using LetsShared.Desktop.Interop;
using LetsShared.Look.Components;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;
using NLog;

namespace LetsPlay.Desktop.Components.Layout;

public partial class MainLayout : IDisposable
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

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
                "You lose your seat and score",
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
                await InvokeAsync(() => OfferUpdateAsync(DialogService, Party, latest));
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

    internal static async Task OfferUpdateAsync(
        IDialogService dialogs,
        Party party,
        ReleaseInfo release
    )
    {
        if (s_offering)
        {
            return;
        }

        s_offering = true;
        try
        {
            IDialogReference? shown = null;
            var parameters = new DialogParameters<UpdateDialog>
            {
                { dialog => dialog.Title, $"LetsPlay {release.Tag} is Out" },
                {
                    dialog => dialog.Text,
                    $"You have {AppInfo.VersionText}, updating restarts LetsPlay"
                },
                {
                    dialog => dialog.Install,
                    progress =>
                        InstallAsync(dialogs, party, release, progress, () => shown?.Close())
                },
            };
            shown = await dialogs.ShowAsync<UpdateDialog>(null, parameters, s_dialogOptions);
            await shown.Result;
        }
        finally
        {
            s_offering = false;
        }
    }

    private static async Task<bool> InstallAsync(
        IDialogService dialogs,
        Party party,
        ReleaseInfo release,
        IProgress<(long Received, long Total)> progress,
        Action close
    )
    {
        // Debug Or Renamed Builds Have No Release Exe To Replace
        if (!Updater.CanInstall)
        {
            Explorer.Open(AppInfo.ReleasesPage);
            close();
            return true;
        }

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

        try
        {
            // A Release Found Earlier May Be Gone, The Newest Wins
            if (await Updater.CheckAsync() is { } latest && latest.Version > release.Version)
            {
                release = latest;
            }

            var path = await Task.Run(() => Updater.DownloadAsync(release, progress));

            // The New Exe Waits Until This One Goes
            Updater.Launch(path);
            (Application.Current.MainWindow as MainWindow)?.EndNow();
            return true;
        }
        catch (InvalidDataException exception)
        {
            // An Unverified Download Never Runs, By Hand Neither
            s_logger.Error(exception, "Failed To Verify Update");
            party.Say(
                "The update could not be verified and was not installed",
                NoticeLevel.Warning
            );
            return false;
        }
        catch (Exception exception)
            when (exception
                    is HttpRequestException
                        or IOException
                        or UnauthorizedAccessException
                        or OperationCanceledException
                        or Win32Exception
            )
        {
            s_logger.Error(exception, "Failed To Update");
            party.Say("The update failed, try again later", NoticeLevel.Warning);
            return false;
        }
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
