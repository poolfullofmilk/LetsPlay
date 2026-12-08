using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels;
using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Desktop.Install;
using LetsPlay.Desktop.Interop;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Layout;

public partial class MainLayout : IDisposable
{
    // Every Dialog Shares One Width
    private static readonly DialogOptions s_dialogOptions = new()
    {
        MaxWidth = MaxWidth.ExtraSmall,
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
        _ = CheckForUpdatesAsync(false);
    }

    protected override void OnAfterRender(bool firstRender)
    {
        // The Page Showed: An Update Says So, And The Exe A Failed One Would Hand Back To Can Go
        if (!firstRender || s_started)
        {
            return;
        }

        s_started = true;
        if (Updater.IsAfterUpdate)
        {
            Party.Say($"Updated to {AppInfo.VersionText}", NoticeLevel.Info);
        }

        _ = Task.Run(Updater.DeleteOtherVersions);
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

    // Shared With Dialogs That Ask Too, Like Update Now During A Party
    internal static async Task<bool> ConfirmAsync(
        IDialogService dialogs,
        string title,
        string text,
        string yes,
        bool ends = false
    )
    {
        var dialog = await dialogs.ShowAsync<ConfirmDialog>(
            (string?)null,
            new DialogParameters<ConfirmDialog>
            {
                { shown => shown.Title, title },
                { shown => shown.Text, text },
                { shown => shown.Yes, yes },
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
                    "End The Party",
                    "This sends every friend home",
                    "End Party",
                    ends: true
                );
        }

        // A Friend Between Games Leaves Without Asking
        return !InGame
            || await ConfirmAsync(
                DialogService,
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
        if (
            await ConfirmAsync(
                DialogService,
                "Back To Lobby",
                "The game ends for everyone",
                "Back To Lobby"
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
            s_dialogOptions
        );
    }

    private static void OpenLogs()
    {
        Explorer.OpenFolder(AppInfo.LogsDirectory);
    }

    private async Task ShowAboutAsync()
    {
        await DialogService.ShowAsync<AboutDialog>((string?)null, s_dialogOptions);
    }

    public void Dispose()
    {
        Party.Changed -= OnChanged;
        Party.Said -= OnSaid;
        AskToLeave = null;
        GC.SuppressFinalize(this);
    }
}
