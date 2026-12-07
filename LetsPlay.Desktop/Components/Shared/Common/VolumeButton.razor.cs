using LetsPlay.Services.Session;
using LetsPlay.Services.Storage;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Common;

public partial class VolumeButton
{
    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    private bool _open;
    private double _effects;
    private double _music;

    private bool Muted => _effects <= 0 && _music <= 0;

    private string Icon =>
        Muted ? Icons.Material.Rounded.VolumeOff
        : Math.Max(_effects, _music) < 0.5 ? Icons.Material.Rounded.VolumeDown
        : Icons.Material.Rounded.VolumeUp;

    private (string Label, double Value, EventCallback<double> Changed)[] Rows =>
        [
            ("Effects", _effects, EventCallback.Factory.Create<double>(this, SlideEffectsAsync)),
            ("Music", _music, EventCallback.Factory.Create<double>(this, SlideMusicAsync)),
        ];

    protected override void OnInitialized()
    {
        var settings = UserSettings.Load();
        _effects = settings.EffectsVolume;
        _music = settings.MusicVolume;
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        // Every Page Load Hears The Saved Volumes
        if (firstRender)
        {
            await JavaScript.CallAsync("letsPlayVolume", _effects, _music);
        }
    }

    private void Toggle()
    {
        _open = !_open;
    }

    private Task SlideEffectsAsync(double value)
    {
        return ApplyAsync(Math.Round(value, 1), _music);
    }

    private Task SlideMusicAsync(double value)
    {
        return ApplyAsync(_effects, Math.Round(value, 1));
    }

    private async Task ApplyAsync(double effects, double music)
    {
        // Heard At Once, Saved Only When A Tenth Changed
        if (effects == _effects && music == _music)
        {
            return;
        }

        (_effects, _music) = (effects, music);
        await JavaScript.CallAsync("letsPlayVolume", effects, music);
        (UserSettings.Load() with { EffectsVolume = effects, MusicVolume = music }).Save();
    }
}
