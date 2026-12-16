using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Common;

public partial class VolumeButton
{
    private bool _open;
    private double _effects = UserSettings.Load().EffectsVolume;
    private double _music = UserSettings.Load().MusicVolume;

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private double Loudest => Math.Max(_effects, _music);

    private string Icon =>
        Loudest <= 0 ? Icons.Material.Rounded.VolumeOff
        : Loudest < 0.5 ? Icons.Material.Rounded.VolumeDown
        : Icons.Material.Rounded.VolumeUp;

    private (string Label, double Value, EventCallback<double> Changed)[] Rows =>
        [
            ("Effects", _effects, Slide(value => SetAsync(value, _music))),
            ("Music", _music, Slide(value => SetAsync(_effects, value))),
        ];

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender)
        {
            await TellPageAsync();
        }
    }

    private void Toggle() => _open = !_open;

    private EventCallback<double> Slide(Func<double, Task> set) =>
        EventCallback.Factory.Create<double>(this, value => set(Math.Round(value, 1)));

    private Task TellPageAsync() => JavaScript.CallAsync("letsPlayVolume", _effects, _music);

    private async Task SetAsync(double effects, double music)
    {
        if ((effects, music) == (_effects, _music))
        {
            return;
        }

        (_effects, _music) = (effects, music);
        await TellPageAsync();
        UserSettings.Update(settings =>
            settings with
            {
                EffectsVolume = effects,
                MusicVolume = music,
            }
        );
    }
}
