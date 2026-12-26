param(
    [string]$ConfigPath = "$env:ProgramData\LifeHub\config.json",
    [string]$LogPath = "$env:ProgramData\LifeHub\agent.log",
    [int]$CountdownSeconds = 30,
    [int]$PollMilliseconds = 3000,
    [int]$MaxPolls = 0
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ReportBeforeEndSeconds = 5
$LogLimitBytes = 1MB

function Write-Log([string]$Message) {
    $line = '{0:yyyy-MM-dd HH:mm:ss} {1}' -f (Get-Date), $Message
    if ((Test-Path $LogPath) -and (Get-Item $LogPath).Length -gt $LogLimitBytes) {
        Move-Item $LogPath "$LogPath.old" -Force
    }
    Add-Content -Path $LogPath -Value $line -Encoding UTF8
}

$config = Get-Content $ConfigPath -Raw | ConvertFrom-Json
$dryRun = $config.dryRun -ne $false
$bootedAt = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
$script:token = $null
$script:tokenExpires = [DateTime]::MinValue

function Get-AccessToken {
    if (-not $script:token -or [DateTime]::UtcNow -ge $script:tokenExpires) {
        $granted = Invoke-RestMethod -Method Post -TimeoutSec 10 -UseBasicParsing `
            -Uri "$($config.issuer)/protocol/openid-connect/token" `
            -Body @{
                grant_type    = 'client_credentials'
                client_id     = $config.clientId
                client_secret = $config.clientSecret
            }
        $script:token = $granted.access_token
        $script:tokenExpires = [DateTime]::UtcNow.AddSeconds([Math]::Max($granted.expires_in - 30, 5))
    }
    $script:token
}

function Send-Once([string]$Path, [hashtable]$Body) {
    $json = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Compress))
    Invoke-RestMethod -Method Post -TimeoutSec 10 -UseBasicParsing -Uri "$($config.url)$Path" `
        -Headers @{ Authorization = "Bearer $(Get-AccessToken)" } `
        -ContentType 'application/json; charset=utf-8' -Body $json
}

function Send-LifeHub([string]$Path, [hashtable]$Body) {
    try {
        Send-Once $Path $Body
    } catch [Net.WebException] {
        if ([int]$_.Exception.Response.StatusCode -ne 401) { throw }
        $script:token = $null
        Send-Once $Path $Body
    }
}

function Start-PowerAction([string]$Action) {
    $mode = if ($Action -eq 'RESTART') { '/r' } else { '/s' }
    $text = if ($Action -eq 'RESTART') { 'reiniciar' } else { 'desligar' }
    if ($dryRun) {
        Write-Log "Dry run: would run shutdown $mode /t $CountdownSeconds"
        return $true
    }
    & "$env:SystemRoot\System32\shutdown.exe" $mode /t $CountdownSeconds /c "O Life Hub vai $text este computador. Para impedir, cancele pelo aplicativo." | Out-Null
    $LASTEXITCODE -eq 0
}

function Stop-PowerAction {
    if ($dryRun) {
        Write-Log 'Dry run: would run shutdown /a'
        return
    }
    & "$env:SystemRoot\System32\shutdown.exe" /a | Out-Null
}

Write-Log "Agent started$(if ($dryRun) { ' in dry run' })"
$running = $null
$reportAt = $null
$failing = $false
$polls = 0

while ($true) {
    try {
        $heartbeat = @{
            name          = $env:COMPUTERNAME
            uptimeSeconds = [Math]::Max(0, [Math]::Round(((Get-Date) - $bootedAt).TotalSeconds))
        }
        if ($running) { $heartbeat.runningCommandId = $running }
        $answer = Send-LifeHub '/agents/pc/heartbeat' $heartbeat

        if ($running -and $answer.canceled) {
            Stop-PowerAction
            Write-Log 'Canceled from the app'
            $running = $null
        } elseif ($running -and [DateTime]::UtcNow -ge $reportAt) {
            Send-LifeHub "/agents/pc/commands/$running/result" @{ succeeded = $true } | Out-Null
            Write-Log 'Reported as done'
            $running = $null
        } elseif (-not $running -and $answer.command -and $answer.command.action -in 'SHUTDOWN', 'RESTART') {
            Write-Log "Received $($answer.command.action)"
            if (Start-PowerAction $answer.command.action) {
                $running = $answer.command.id
                $reportAt = [DateTime]::UtcNow.AddSeconds($CountdownSeconds - $ReportBeforeEndSeconds)
            } else {
                Write-Log 'Windows refused the command'
                Send-LifeHub "/agents/pc/commands/$($answer.command.id)/result" @{ succeeded = $false } | Out-Null
            }
        }
        if ($failing) { Write-Log 'Life Hub answers again' }
        $failing = $false
    } catch {
        if (-not $failing) { Write-Log "Life Hub does not answer: $($_.Exception.Message)" }
        $failing = $true
    }
    $polls += 1
    if ($MaxPolls -gt 0 -and $polls -ge $MaxPolls) { break }
    Start-Sleep -Milliseconds $PollMilliseconds
}
