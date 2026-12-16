using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Common;

internal static class DialogServiceExtensions
{
    public static Task<IDialogReference> OpenAsync<TDialog>(
        this IDialogService dialogs,
        MaxWidth width,
        DialogParameters? parameters = null
    )
        where TDialog : IComponent =>
        dialogs.ShowAsync<TDialog>(
            null,
            parameters ?? [],
            new DialogOptions { MaxWidth = width, FullWidth = true }
        );
}
