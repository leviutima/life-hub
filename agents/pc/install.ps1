#Requires -RunAsAdministrator
param([Parameter(Mandatory)][string]$ConfigPath)

$ErrorActionPreference = 'Stop'
$taskName = 'LifeHub Agent'
$programFolder = "$env:ProgramFiles\LifeHub"
$dataFolder = "$env:ProgramData\LifeHub"
$powershell = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"

$config = Get-Content $ConfigPath -Raw | ConvertFrom-Json
foreach ($name in 'url', 'issuer', 'clientId', 'clientSecret') {
    if (-not $config.$name) { throw "The configuration has no $name" }
}

if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName $taskName
}

New-Item -ItemType Directory -Force $programFolder, $dataFolder | Out-Null
& "$env:SystemRoot\System32\icacls.exe" $dataFolder /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not protect the configuration folder' }
Copy-Item "$PSScriptRoot\agent.ps1" "$programFolder\agent.ps1" -Force
[IO.File]::WriteAllText("$dataFolder\config.json", ($config | ConvertTo-Json))

$action = New-ScheduledTaskAction -Execute $powershell `
    -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$programFolder\agent.ps1`""
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew `
    -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $taskName -Force -Action $action -Settings $settings `
    -Trigger (New-ScheduledTaskTrigger -AtStartup) `
    -Principal (New-ScheduledTaskPrincipal -UserId 'S-1-5-18' -LogonType ServiceAccount -RunLevel Highest) | Out-Null

$tailscale = "$env:ProgramFiles\Tailscale\tailscale.exe"
if (Test-Path $tailscale) {
    & $tailscale set --unattended=true
    if ($LASTEXITCODE -ne 0) { Write-Warning 'Tailscale will only connect after someone signs in to Windows' }
}

Start-ScheduledTask -TaskName $taskName
Start-Sleep -Seconds 6
Get-Content "$dataFolder\agent.log" -Tail 3
Write-Host "Installed. State: $((Get-ScheduledTask -TaskName $taskName).State)"
