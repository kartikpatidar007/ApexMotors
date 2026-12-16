$ErrorActionPreference = 'Stop'

$ngrok = Get-Command ngrok -ErrorAction SilentlyContinue
if (-not $ngrok) {
  $wingetLink = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\ngrok.exe'
  if (Test-Path $wingetLink) {
    $ngrokPath = $wingetLink
  } else {
    Write-Error 'ngrok not found. Install with: winget install --id Ngrok.Ngrok -e'
  }
} else {
  $ngrokPath = $ngrok.Source
}

Write-Host 'Starting fixed ngrok tunnel at https://anybody-manual-tubular.ngrok-free.dev -> http://localhost:3000' -ForegroundColor Cyan
Write-Host 'Note: If this is your first time running ngrok on this PC, run: ngrok config add-authtoken <YOUR_TOKEN>' -ForegroundColor Yellow

& $ngrokPath http --domain=anybody-manual-tubular.ngrok-free.dev 3000
