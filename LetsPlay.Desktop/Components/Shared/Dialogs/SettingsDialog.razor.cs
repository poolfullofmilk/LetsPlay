using LetsPlay.Data.Enums;
using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class SettingsDialog
{
    private UserSettings _settings = UserSettings.Load();
    private GraphicsQuality? _graphics;

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    [Parameter]
    public required Func<IEnumerable<GameAction>> Actions { get; set; }

    protected override async Task OnInitializedAsync() =>
        _graphics = await AskGraphicsAsync(_settings.Graphics);

    private static string? AboutOf(GraphicsQuality? quality) =>
        quality switch
        {
            GraphicsQuality.Low => "Simpler for weak PCs",
            GraphicsQuality.Medium => "Sharp with moving light",
            GraphicsQuality.Maximum => "All effects for strong PCs",
            _ => null,
        };

    private Task<GraphicsQuality?> AskGraphicsAsync(GraphicsQuality? chosen) =>
        JavaScript.AskAsync<GraphicsQuality?>("letsPlayGraphics", chosen);

    private async Task PickGraphicsAsync(GraphicsQuality? picked)
    {
        Keep(settings => settings with { Graphics = picked });
        _graphics = await AskGraphicsAsync(picked);
    }

    private Task KeepSoundAsync(Func<UserSettings, UserSettings> change)
    {
        Keep(change);
        return JavaScript.CallAsync("letsPlayVolume", _settings.EffectsLevel, _settings.MusicLevel);
    }

    private void Keep(Func<UserSettings, UserSettings> change)
    {
        _settings = change(_settings);
        UserSettings.Update(change);
    }

    private Task RunAsync(GameAction action)
    {
        MudDialog.Close();
        return action.RunAsync();
    }

    public sealed record GameAction(string Title, Func<Task> RunAsync)
    {
        public string Button { get; init; } = "Open";

        public string? About { get; init; }

        public bool Removes { get; init; }

        public Func<Task>? ForceAsync { get; init; }
    }
}
