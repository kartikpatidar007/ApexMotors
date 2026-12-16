$ErrorActionPreference = 'Stop'

$cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cloudflared) {
  $defaultPath = 'C:\Program Files (x86)\cloudflared\cloudflared.exe'
  if (Test-Path $defaultPath) {
    $cloudflared = $defaultPath
  } else {
    Write-Error 'cloudflared not found. Install with: winget install --id Cloudflare.cloudflared -e'
  }
} else {
  $cloudflared = $cloudflared.Source
}

Write-Host 'Starting Cloudflare Quick Tunnel for http://localhost:3000 (Next.js + /strapi-proxy -> Strapi :1337)...' -ForegroundColor Cyan
Write-Host 'Make sure both backend (1337) and frontend (3000) are running.' -ForegroundColor Yellow

& $cloudflared tunnel --url http://localhost:3000
