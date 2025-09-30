# scripts/dev.ps1
$ErrorActionPreference = "Stop"

function Wait-Port($h, $p, $timeoutSec = 120) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  while ($sw.Elapsed.TotalSeconds -lt $timeoutSec) {
    try {
      $client = New-Object System.Net.Sockets.TcpClient
      $async = $client.BeginConnect($h, $p, $null, $null)
      if ($async.AsyncWaitHandle.WaitOne(500)) {
        $client.EndConnect($async) | Out-Null
        $client.Dispose()
        return $true
      }
      $client.Dispose()
    } catch { Start-Sleep -Milliseconds 250 }
  }
  throw "Timeout waiting for host $h on port $p"
}

function Wait-Http($url, $timeoutSec = 120) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  while ($sw.Elapsed.TotalSeconds -lt $timeoutSec) {
    try {
      $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
      if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 500) { return $true }
    } catch { Start-Sleep -Milliseconds 500 }
  }
  throw "Timeout waiting for $url"
}

# Start server (port 4000)
$server = Start-Process powershell -ArgumentList @(
  "-NoProfile","-ExecutionPolicy","Bypass",
  "-Command","cd server; npm run dev"
) -PassThru -WindowStyle Minimized

# Start client (Vite at 5173)
$client = Start-Process powershell -ArgumentList @(
  "-NoProfile","-ExecutionPolicy","Bypass",
  "-Command","cd client; npm run dev"
) -PassThru -WindowStyle Minimized

# Ensure children close when this script exits
$null = Register-EngineEvent PowerShell.Exiting -Action {
  try { if (-not $server.HasExited) { $server.Kill() } } catch {}
  try { if (-not $client.HasExited) { $client.Kill() } } catch {}
}

Write-Host "Waiting for server on port 4000..." -ForegroundColor Cyan
Wait-Port "localhost" 4000 | Out-Null
Write-Host "Server ready."

Write-Host "Waiting for Vite at http://localhost:5173 ..." -ForegroundColor Cyan
Wait-Http "http://localhost:5173" | Out-Null
Write-Host "Client ready."

# Open the small app-like window (you already have scripts/launch-app.ps1)
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts/launch-app.ps1"

# Keep the parent alive so child processes stay running
Wait-Process -Id $server.Id, $client.Id
