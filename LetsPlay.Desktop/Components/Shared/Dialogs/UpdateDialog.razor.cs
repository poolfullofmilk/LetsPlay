using System.ComponentModel;
using System.Net.Http;
using System.Windows;
using LetsPlay.Data.Enums;
using LetsPlay.Data.Helpers;
using LetsPlay.Data.ViewModels;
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

    [Parameter]
    public required ReleaseInfo Release { get; set; }

    private bool _isInstalling;
    private double _percent;

    private async Task InstallAsync()
    {
        // Debug Or Renamed Builds Have No Release Exe To Replace
        if (!Updater.CanInstall)
        {
            Explorer.Open(AppInfo.ReleasesPage);
            MudDialog.Close();
            return;
        }

        _isInstalling = true;
        await SetClosableAsync(false);
        try
        {
            var progress = new Progress<(long Received, long Total)>(report =>
            {
                _percent = report.Total > 0 ? report.Received * 100.0 / report.Total : 0;
                StateHasChanged();
            });
            var path = await Task.Run(() => Updater.DownloadAsync(Release, progress));

            // The New Exe Waits For This One, Which Says Goodbye And Goes
            Updater.Launch(path);
            (Application.Current.MainWindow as MainWindow)?.EndNow();
        }
        catch (InvalidDataException exception)
        {
            // An Unverified Download Never Runs, By Hand Neither
            s_logger.Error(exception, "Failed To Verify Update");
            await FailAsync("The Update Could Not Be Verified And Was Not Installed");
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
            await FailAsync("The Update Failed, Try Again Later");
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
        return MudDialog.SetOptionsAsync(
            MudDialog.Options with
            {
                CloseOnEscapeKey = closable,
                CloseButton = closable,
            }
        );
    }
}
