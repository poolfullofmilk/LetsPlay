using System.ComponentModel;
using System.Net.Http;
using System.Windows;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels;
using LetsPlay.Desktop.Components.Layout;
using LetsPlay.Desktop.Install;
using LetsPlay.Desktop.Interop;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using MudBlazor;
using NLog;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class UpdateDialog
{
    private static readonly Logger s_logger = LogManager.GetCurrentClassLogger();

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IDialogService DialogService { get; set; }

    [Parameter]
    public required ReleaseInfo Release { get; set; }

    private bool _isInstalling;
    private int _percent;
    private string _sizeText = "";

    private async Task InstallAsync()
    {
        // Debug Or Renamed Builds Have No Release Exe To Replace
        if (!Updater.CanInstall)
        {
            Explorer.Open(AppInfo.ReleasesPage);
            MudDialog.Close();
            return;
        }

        // Updating Restarts LetsPlay, So During A Party It Asks First, Red Like End Party
        if (
            Party.State != PartyState.Off
            && !await MainLayout.ConfirmAsync(
                DialogService,
                "Update LetsPlay",
                "Updating restarts LetsPlay and ends the party",
                ends: true
            )
        )
        {
            return;
        }

        _isInstalling = true;
        await SetClosableAsync(false);
        try
        {
            var progress = new Progress<(long Received, long Total)>(report =>
            {
                // Redrawn Once Per Percent, Not Per Chunk
                var percent =
                    report.Total > 0 ? (int)Math.Min(100, report.Received * 100 / report.Total) : 0;
                if (percent == _percent && _sizeText.Length > 0)
                {
                    return;
                }

                _percent = percent;
                _sizeText =
                    report.Total > 0
                        ? $"{report.Received / 1048576.0:0} MB of {report.Total / 1048576.0:0} MB"
                        : $"{report.Received / 1048576.0:0} MB";
                StateHasChanged();
            });
            // A Release Found Earlier May Be Gone, The Newest Wins
            var release = Release;
            if (await Updater.CheckAsync() is { } latest && latest.Version > release.Version)
            {
                release = latest;
            }

            var path = await Task.Run(() => Updater.DownloadAsync(release, progress));

            // The New Exe Waits For This One, Which Says Goodbye And Goes
            Updater.Launch(path);
            (Application.Current.MainWindow as MainWindow)?.EndNow();
        }
        catch (InvalidDataException exception)
        {
            // An Unverified Download Never Runs, By Hand Neither
            s_logger.Error(exception, "Failed To Verify Update");
            await FailAsync("The update could not be verified and was not installed");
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
            await FailAsync("The update failed, try again later");
        }
    }

    private async Task FailAsync(string text)
    {
        Party.Say(text, NoticeLevel.Warning);
        _isInstalling = false;
        await SetClosableAsync(true);
    }

    private Task SetClosableAsync(bool closable)
    {
        // Redraws The Title Too, Whose Close Button Follows The Download
        return MudDialog.SetOptionsAsync(MudDialog.Options with { CloseOnEscapeKey = closable });
    }
}
