using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class ConfirmDialog
{
    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    [Parameter]
    public required string Title { get; set; }

    [Parameter]
    public required string Text { get; set; }

    [Parameter]
    public required string Yes { get; set; }

    // Ends The Party, So Red Like The Button That Asked
    [Parameter]
    public bool Ends { get; set; }
}
