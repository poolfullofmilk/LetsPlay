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
