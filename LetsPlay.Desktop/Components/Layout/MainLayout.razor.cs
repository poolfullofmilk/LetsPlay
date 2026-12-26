using System.Windows;
using LetsPlay.Data.Enums;
using LetsPlay.Desktop.Components.Shared.Common;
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
    private static bool s_started;
    private static ReleaseInfo? s_availableUpdate;

    internal static Func<Task<bool>>? AskToLeave { get; private set; }

    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

    [Inject]
    public required ISnackbar Snackbar { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private string? ShownCode => Party.InGame && Party.IsHost ? Party.Code : null;

    private bool CanVote =>
        Party.InGame && !Party.Practising && Party.Lobby?.Me is { Watching: false };

    private bool CanLeave => Party.State == PartyState.Live && (!Party.InGame || Party.Practising);

    private string LeaveText =>
        Party.Practising ? "Stop Practice"
        : Party.EndsWithMe ? "End Party"
        : "Leave Party";

    private bool IsAlone => Party.Practising || Party.Lobby is not { Players.Length: > 1 };

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        Party.Said -= OnSaid;
        AskToLeave = null;
        GC.SuppressFinalize(this);
    }

    internal static Task OfferUpdateAsync(
        IDialogService dialogs,
        Party party,
        ReleaseInfo release
    ) =>
        UpdateDialog.OfferAsync(dialogs, release, (latest, progress) =>
            InstallAsync(dialogs, party, latest, progress)
        );

    protected override void OnInitialized()
    {
        Party.Changed += OnChanged;
        Party.Said += OnSaid;
        AskToLeave = AskLeaveAsync;

        _ = Party.EndAfterReloadAsync();
    }

    protected override void OnAfterRender(bool firstRender)
    {
        if (!firstRender)
        {
            return;
        }

        var settings = UserSettings.Load();
        _ = JavaScript.CallAsync("letsPlayVolume", settings.EffectsLevel, settings.MusicLevel);
        _ = JavaScript.CallAsync("letsPlayGraphics", settings.Graphics);
        if (s_started)
        {
            return;
        }

        s_started = true;
        Party.Likes.Ask();
        _ = StartUpdatesAsync();
        _ = Task.Run(Updater.DeleteOtherVersions);
    }

    private static async Task<bool> InstallAsync(
        IDialogService dialogs,
        Party party,
        ReleaseInfo release,
        IProgress<(long Received, long Total)> progress
    )
    {
        if (
            party.State != PartyState.Off
            && !await ConfirmDialog.AskAsync(
                dialogs,
                "Update LetsPlay",
                party.EndsWithMe
                    ? "Updating restarts LetsPlay and ends the party"
                    : "Updating restarts LetsPlay so you leave the party",
                removes: true
            )
        )
        {
            return false;
        }

        await Updater.LaunchAsync(await Updater.DownloadNewestAsync(release, progress));
        (Application.Current.MainWindow as MainWindow)?.EndNow();
        return true;
    }

    private async Task StartUpdatesAsync()
    {
        var changes = await Updater.FindChangesAsync(UserSettings.Load().SeenCommit);
        if (changes is not null)
        {
            UserSettings.Update(settings => settings with { SeenCommit = Updater.App.Commit });
        }

        if (changes is { Count: > 0 })
        {
            await ChangesDialog.ShowAsync(DialogService, changes);
        }
        else if (Updater.IsAfterUpdate)
        {
            Party.Say($"Updated to {Updater.App.VersionText}", NoticeLevel.Info);
        }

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

    private Task OfferByHandAsync(ReleaseInfo release)
    {
        s_availableUpdate = release;
        return OfferUpdateAsync(DialogService, Party, release);
    }

    private void OnChanged() => _ = InvokeAsync(StateHasChanged);

    private void OnSaid(string text, NoticeLevel level) =>
        _ = InvokeAsync(() =>
            Snackbar.Add(
                text,
                level switch
                {
                    NoticeLevel.Warning => Severity.Warning,
                    NoticeLevel.Error => Severity.Error,
                    _ => Severity.Info,
                }
            )
        );

    private Task<IDialogReference> OpenStatsAsync() =>
        DialogService.OpenAsync<StatsDialog>(MaxWidth.Medium);

    private Task<IDialogReference> OpenGuideAsync() =>
        DialogService.OpenAsync<GuideDialog>(MaxWidth.Large);

    private Task<IDialogReference> OpenSettingsAsync() =>
        DialogService.OpenAsync<SettingsDialog>(
            MaxWidth.Small,
            new DialogParameters<SettingsDialog> { { dialog => dialog.Actions, GameActions } }
        );

    private IEnumerable<SettingsDialog.GameAction> GameActions()
    {
        if (!Party.InGame)
        {
            yield break;
        }

        yield return new("Full Screen", () => JavaScript.CallAsync("letsPlay.fullScreen"))
        {
            Button = "Enter",
        };
        yield return new("Copy Picture", Party.CopyPictureAsync) { Button = "Copy" };
        yield return new("Stats", OpenStatsAsync);
        yield return new("Games Guide", OpenGuideAsync);
        if (CanVote)
        {
            yield return new("End Game", () => Party.VoteAsync("end"))
            {
                Button = "Vote",
                About = "Ends after this round once everyone agrees",
                ForceAsync = () => Party.ForceAsync("end"),
            };
        }

        if (Party.IsHost && !Party.Practising)
        {
            yield return new("Back to Lobby", BackToLobbyAsync)
            {
                Button = "Go",
                About = "The game ends for everyone",
            };
        }

        yield return new(LeaveText, LeaveAsync) { Removes = true };
    }

    private async Task<bool> AskLeaveAsync() =>
        (Party.IsHost ? IsAlone : !Party.InGame)
        || await ConfirmDialog.AskAsync(
            DialogService,
            LeaveText,
            Party.EndsWithMe ? "Every friend goes home"
                : Party.IsHost ? "Your friends play on and one of them hosts"
                : "You can rejoin and play on with your score",
            removes: true
        );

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
}
