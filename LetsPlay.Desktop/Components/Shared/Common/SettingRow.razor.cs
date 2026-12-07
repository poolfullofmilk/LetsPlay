using Microsoft.AspNetCore.Components;

namespace LetsPlay.Desktop.Components.Shared.Common;

public partial class SettingRow
{
    [Parameter]
    public required string Title { get; set; }

    [Parameter]
    public string? Description { get; set; }

    [Parameter]
    public RenderFragment? ChildContent { get; set; }
}
