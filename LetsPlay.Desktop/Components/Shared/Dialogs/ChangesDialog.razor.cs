using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class ChangesDialog
{
    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    // Commit Titles, Newest First
    [Parameter]
    public required IReadOnlyList<string> Changes { get; set; }
}
