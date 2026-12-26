using LetsPlay.Desktop.Components.Shared.Dialogs;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Common;

public partial class LikeButtons
{
    private static readonly (bool Liked, string Text, string Icon)[] s_thumbs =
    [
        (true, "Like", Icons.Material.Rounded.ThumbUp),
        (false, "Dislike", Icons.Material.Rounded.ThumbDown),
    ];

    [Inject]
    public required Party Party { get; set; }

    [Parameter]
    public required GuideDialog.Game Game { get; set; }

    [Parameter]
    public bool ShowsTotals { get; set; }

    private bool? Mine => Party.Likes.Mine.TryGetValue(Game.Id, out var liked) ? liked : null;

    private int[] Totals => Party.Likes.Totals.GetValueOrDefault(Game.Id) ?? [0, 0];
}
