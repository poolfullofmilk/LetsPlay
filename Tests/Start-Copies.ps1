# Builds Debug, Then Starts A Host And Its Friends
# Each Copy Keeps Its Files Under Its Own Sandbox
param([int]$Friends = 3, [switch]$NoBuild, [switch]$ForceTurn, [string]$Server)
$root = Split-Path -Parent $PSScriptRoot
$work = Join-Path $env:TEMP "LetsPlay Tests"
$exe = "$root\LetsPlay.Desktop\bin\Debug\net11.0-windows10.0.26100.0\LetsPlay.Desktop.exe"
Get-Process LetsPlay.Desktop -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Stop-Process -Force
Start-Sleep -Milliseconds 800
if (-not $NoBuild) {
    $output = dotnet build "$root\LetsPlay.Desktop" -nologo -v q 2>&1
    $output | Select-String -Pattern "error|warning" | ForEach-Object { $_.Line -replace '\[C:.*\]', '' } | Sort-Object -Unique
}

# Tiled On The Main Monitor, In Physical Pixels
Add-Type -Namespace StartCopies -Name Dpi -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(System.IntPtr value); [DllImport("user32.dll")] public static extern uint GetDpiForSystem();'
[StartCopies.Dpi]::SetProcessDpiAwarenessContext([System.IntPtr](-4)) | Out-Null
Add-Type -AssemblyName System.Windows.Forms
$area = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$count = $Friends + 1
$columns = [Math]::Ceiling([Math]::Sqrt($count))
$rows = [Math]::Ceiling($count / $columns)

# Never Below The Window's Least Size, 960 By 600: Tiles Overlap Rather Than Spill Onto Another Monitor
$scale = [StartCopies.Dpi]::GetDpiForSystem() / 96
$width = [Math]::Max([int]($area.Width / $columns), [int](960 * $scale))
$height = [Math]::Max([int]($area.Height / $rows), [int](600 * $scale))
$stepX = if ($columns -gt 1) { [Math]::Max(0, [int](($area.Width - $width) / ($columns - 1))) } else { 0 }
$stepY = if ($rows -gt 1) { [Math]::Max(0, [int](($area.Height - $height) / ($rows - 1))) } else { 0 }
$names = "Host", "Amy", "Ben", "Cleo", "Dan", "Eve", "Finn", "Gus"
for ($index = 0; $index -lt $count; $index++) {
    $sandbox = "$work\sandbox-$index"
    $folder = "$sandbox\AppData\LetsPlay Debug"
    New-Item -ItemType Directory -Force $folder | Out-Null
    $left = $area.Left + ($index % $columns) * $stepX
    $top = $area.Top + [Math]::Floor($index / $columns) * $stepY
    $settings = [ordered]@{ Name = $names[$index]; Window = [ordered]@{ Left = $left; Top = $top; Right = $left + $width; Bottom = $top + $height; IsMaximized = $false } }
    if ($Server) { $settings.Server = $Server }
    [System.IO.File]::WriteAllText("$folder\settings.json", ($settings | ConvertTo-Json))
    $env:LETSPLAY_ROOT = $sandbox
    $env:LETSPLAY_DEBUG_PORT = "$(9401 + $index)"
    $env:LETSPLAY_FORCE_TURN = if ($ForceTurn) { "1" } else { $null }

    # Never Steals Focus
    $env:LETSPLAY_QUIET = "1"
    Start-Process -FilePath $exe | Out-Null
}

# A Minute For All, A Crashed Copy Never Hangs This
$deadline = (Get-Date).AddSeconds(60)
for ($index = 0; $index -lt $count; $index++) {
    while ((Get-Date) -lt $deadline) {
        try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$(9401 + $index)/json" | Out-Null; break } catch { Start-Sleep -Milliseconds 250 }
    }
}
"ready $count"
