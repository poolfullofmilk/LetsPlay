using Microsoft.AspNetCore.Components;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Common;

internal static class DialogServiceExtensions
{
    public static Task OpenAsync<TDialog>(this IDialogService dialogs, MaxWidth width)
        where TDialog : IComponent =>
        dialogs.ShowAsync<TDialog>(
            (string?)null,
            new DialogOptions { MaxWidth = width, FullWidth = true }
        );
}
