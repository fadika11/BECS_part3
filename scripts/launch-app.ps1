# scripts/launch-app.ps1

# === CONFIG ===
$Url    = "http://localhost:5173"
$Width  = 680
$Height = 650
# =============

$UniqueUrl = "$Url#win=${Width}x${Height}&ts=$([guid]::NewGuid())"

# fresh profile so --window-size is honored every time
$ProfileDir = Join-Path $env:TEMP "becs-app-profile"
if (Test-Path $ProfileDir) { Remove-Item -Recurse -Force $ProfileDir | Out-Null }
New-Item -ItemType Directory -Path $ProfileDir | Out-Null

$Args = @(
  "--app=$UniqueUrl",
  "--window-size=$Width,$Height",
  "--window-position=0,0",
  "--user-data-dir=$ProfileDir",
  "--new-window",
  "--disable-features=RendererCodeIntegrity"
)

function Find-Browser {
  # 1) PATH
  $cmd = Get-Command msedge.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $cmd = Get-Command chrome.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }

  # 2) Registry App Paths
  $regKeys = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe',
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe'
  )
  foreach ($k in $regKeys) {
    try {
      $p = (Get-ItemProperty -Path $k -ErrorAction Stop).'(default)'
      if ($p -and (Test-Path $p)) { return $p }
    } catch {}
  }

  # 3) Common locations
  $candidates = @(
    "$Env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$Env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
    "$Env:LocalAppData\Microsoft\Edge\Application\msedge.exe",
    "$Env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$Env:ProgramFiles(x86)\Google\Chrome\Application\chrome.exe",
    "$Env:LocalAppData\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { $_ -and (Test-Path $_) }

  if ($candidates.Count -gt 0) { return $candidates[0] }

  return $null
}

$exe = Find-Browser
if ($exe) {
  Write-Host ("Launching app window with:`n`"{0}`" {1}" -f $exe, ($Args -join ' ')) -ForegroundColor Green
  # IMPORTANT: pass the exe separately so spaces in the path are handled
  Start-Process -FilePath $exe -ArgumentList $Args
} else {
  Write-Warning "Edge/Chrome not found. Opening default browser (size flags won't apply)."
  Start-Process $Url
}
