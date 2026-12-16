# Posts A Release's Features To The Patch Notes Channel
# The Webhook And The Role Stay In ~\.letsplay\discord.json, Never Here
param([Parameter(Mandatory)][string]$Version, [Parameter(Mandatory)][string]$Notes, [string]$Config = "$env:USERPROFILE\.letsplay\discord.json")
$ErrorActionPreference = "Stop"
$repository = "https://github.com/poolfullofmilk/LetsPlay"
$discord = Get-Content $Config -Raw | ConvertFrom-Json
$features = Get-Content $Notes -Encoding UTF8 | Where-Object { $_.Trim() } | ForEach-Object { "- $($_.Trim())" }
$body = @{
    content = "<@&$($discord.role)>"
    allowed_mentions = @{ roles = @("$($discord.role)") }
    embeds = @(
        @{
            title = "LetsPlay v$Version"
            url = "$repository/releases/latest"
            description = "$($features -join "`n")`n`n[Download]($repository/releases/latest)"
            color = 0x3D8BFD
            footer = @{ text = "An open LetsPlay offers the update by itself" }
        }
    )
}

# Waits For Discord's Answer, So A Refused Post Fails Here
$bytes = [System.Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6))
$message = Invoke-RestMethod -Uri "$($discord.webhook)?wait=true" -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes
"Posted v$Version, Message $($message.id)"
