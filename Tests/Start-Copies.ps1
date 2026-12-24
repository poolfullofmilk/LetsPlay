param([int]$Friends = 3, [switch]$NoBuild, [switch]$ForceTurn, [string]$Server, [string]$Display)
$root = Split-Path -Parent $PSScriptRoot
$work = Join-Path $env:TEMP "LetsPlay Tests"
$exe = "$root\LetsPlay.Desktop\bin\Debug\net11.0-windows10.0.26100.0\LetsPlay.Desktop.exe"
Get-Process LetsPlay.Desktop -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Stop-Process -Force
Start-Sleep -Milliseconds 800
if (-not $NoBuild) {
    $output = dotnet build "$root\LetsPlay.Desktop" -nologo -v q 2>&1
    $output | Select-String -Pattern "error|warning" | ForEach-Object { $_.Line -replace '\[C:.*\]', '' } | Sort-Object -Unique
}

Add-Type -Namespace StartCopies -Name User -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(System.IntPtr value); [DllImport("user32.dll")] public static extern bool ShowWindowAsync(System.IntPtr window, int how);'
[StartCopies.User]::SetProcessDpiAwarenessContext([System.IntPtr](-4)) | Out-Null
Add-Type -AssemblyName System.Windows.Forms
$screens = @([System.Windows.Forms.Screen]::AllScreens | Sort-Object { $_.Bounds.X })
$screen = switch ($Display) { "" { [System.Windows.Forms.Screen]::PrimaryScreen } "Left" { $screens[0] } "Right" { $screens[-1] } default { $screens | Where-Object { $_.DeviceName.Split([char]92)[-1] -eq $Display } } }
if (-not $screen) { throw "No Monitor Named $Display" }
$area = $screen.WorkingArea
$width = [Math]::Min($area.Width, 1600)
$height = [Math]::Min($area.Height, [int]($width * 0.6))
$left = $area.Left + [int](($area.Width - $width) / 2)
$top = $area.Top + [int](($area.Height - $height) / 2)

$count = $Friends + 1
$names = "Sam", "Amy", "Ben", "Cleo", "Dan", "Eve", "Finn", "Gus", "Hana", "Ivo"
$copies = @(for ($index = 0; $index -lt $count; $index++) {
    $sandbox = "$work\sandbox-$index"
    $folder = "$sandbox\AppData\LetsPlay Debug"
    New-Item -ItemType Directory -Force $folder | Out-Null
    $settings = [ordered]@{ Name = $names[$index]; Window = [ordered]@{ Left = $left; Top = $top; Right = $left + $width; Bottom = $top + $height; IsMaximized = $false } }
    if ($Server) { $settings.Server = $Server }
    [System.IO.File]::WriteAllText("$folder\settings.json", ($settings | ConvertTo-Json))
    $env:LETSPLAY_ROOT = $sandbox
    $env:LETSPLAY_DEBUG_PORT = "$(9401 + $index)"
    $env:LETSPLAY_FORCE_TURN = if ($ForceTurn) { "1" } else { $null }

    $env:LETSPLAY_QUIET = "1"
    Start-Process -FilePath $exe -PassThru
})

$deadline = (Get-Date).AddSeconds(60)
for ($index = 0; $index -lt $count; $index++) {
    while ((Get-Date) -lt $deadline) {
        try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$(9401 + $index)/json" | Out-Null; break } catch { Start-Sleep -Milliseconds 250 }
    }

    if ($index) {
        $copies[$index].Refresh()
        [StartCopies.User]::ShowWindowAsync($copies[$index].MainWindowHandle, 7) | Out-Null
    }
}
"ready $count"
