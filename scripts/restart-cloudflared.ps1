param(
    [string]$Token,
    [string]$CloudflaredPath = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $projectRoot ".env"
$stdoutLog = Join-Path $projectRoot "tunnel.log"
$stderrLog = Join-Path $projectRoot "tunnel_err.log"

function Get-EnvValue {
    param(
        [string]$Path,
        [string]$Name
    )

    if (-not (Test-Path $Path)) {
        return $null
    }

    foreach ($line in Get-Content $Path) {
        if ($line -match "^\s*$Name\s*=\s*(.*)\s*$") {
            $value = $Matches[1].Trim()
            if (
                ($value.StartsWith('"') -and $value.EndsWith('"')) -or
                ($value.StartsWith("'") -and $value.EndsWith("'"))
            ) {
                $value = $value.Substring(1, $value.Length - 2)
            }

            return $value
        }
    }

    return $null
}

if (-not $Token) {
    $Token = $env:CLOUDFLARED_TOKEN
}

if (-not $Token) {
    $Token = Get-EnvValue -Path $envFile -Name "CLOUDFLARED_TOKEN"
}

if (-not $Token) {
    throw "Missing CLOUDFLARED_TOKEN. Set it in the environment or in .env."
}

if (-not (Test-Path $CloudflaredPath)) {
    throw "cloudflared.exe not found at '$CloudflaredPath'."
}

$existingProcesses = Get-Process cloudflared -ErrorAction SilentlyContinue
if ($existingProcesses) {
    $existingProcesses | Stop-Process -Force
    Start-Sleep -Seconds 2
}

if (Test-Path $stdoutLog) {
    Remove-Item -LiteralPath $stdoutLog -Force
}

if (Test-Path $stderrLog) {
    Remove-Item -LiteralPath $stderrLog -Force
}

$process = Start-Process `
    -FilePath $CloudflaredPath `
    -ArgumentList @("tunnel", "run", "--token", $Token) `
    -RedirectStandardOutput $stdoutLog `
    -RedirectStandardError $stderrLog `
    -WindowStyle Hidden `
    -PassThru

Start-Sleep -Seconds 3

if ($process.HasExited) {
    throw "cloudflared exited immediately. Check $stderrLog."
}

Write-Output "cloudflared restarted successfully."
Write-Output "PID: $($process.Id)"
Write-Output "stderr log: $stderrLog"
