using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class SettingsDialog
{
    private double _effects = UserSettings.Load().EffectsVolume;
    private double _music = UserSettings.Load().MusicVolume;

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    [Parameter]
    public required Func<IEnumerable<GameAction>> Actions { get; set; }

    private (string Title, double Value, EventCallback<double> Changed)[] Volumes =>
        [
            ("Effects", _effects, Slide(value => SetAsync(value, _music))),
            ("Music", _music, Slide(value => SetAsync(_effects, value))),
        ];

    private EventCallback<double> Slide(Func<double, Task> set) =>
        EventCallback.Factory.Create<double>(this, value => set(Math.Round(value, 1)));

    private async Task SetAsync(double effects, double music)
    {
        if ((effects, music) == (_effects, _music))
        {
            return;
        }

        (_effects, _music) = (effects, music);
        await JavaScript.CallAsync("letsPlayVolume", effects, music);
        UserSettings.Update(settings =>
            settings with
            {
                EffectsVolume = effects,
                MusicVolume = music,
            }
        );
    }

    private Task RunAsync(GameAction action)
    {
        MudDialog.Close();
        return action.RunAsync();
    }

    public sealed record GameAction(string Title, string Button, Func<Task> RunAsync)
    {
        public string? About { get; init; }

        public bool Removes { get; init; }

        public Func<Task>? ForceAsync { get; init; }
    }
}
