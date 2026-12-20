param(
  [string]$ProjectPath = "C:\apps\popiplug-ai",
  [string]$HealthUrl = "http://127.0.0.1:4000/api/health"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Set-Location $ProjectPath

Write-Host "== Docker services ==" -ForegroundColor Cyan
docker compose ps

Write-Host "`n== Backend health ==" -ForegroundColor Cyan
try {
  $health = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 10
  $health | ConvertTo-Json -Depth 8
} catch {
  Write-Host "Healthcheck falhou: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

Write-Host "`n== Recent backend logs ==" -ForegroundColor Cyan
docker logs popiplug-backend --tail 80

Write-Host "`n== Recent frontend logs ==" -ForegroundColor Cyan
docker logs popiplug-frontend --tail 80
