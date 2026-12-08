using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class DialogTitle
{
    // MudBlazor Renders Titles Outside The Dialog's Cascade
    [Parameter]
    public required IMudDialogInstance Dialog { get; set; }

    [Parameter]
    public required string Text { get; set; }

    // Off While The Dialog Must Stay Open, Like An Update Downloading
    [Parameter]
    public bool Closable { get; set; } = true;
}
