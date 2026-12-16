using LetsPlay.Desktop.Components.Shared.Dialogs;
using Microsoft.AspNetCore.Components;

namespace LetsPlay.Desktop.Components.Shared.Common;

public partial class GameLabel
{
    [Parameter]
    public required GuideDialog.Game Game { get; set; }

    [Parameter]
    public string? Search { get; set; }

    [Parameter]
    public bool ShowsRule { get; set; }
}
