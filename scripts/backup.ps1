param(
  [string]$ProjectPath = "C:\apps\popiplug-ai",
  [string]$BackupPath = "C:\apps\backups\popiplug-ai"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $BackupPath $timestamp
New-Item -ItemType Directory -Force -Path $target | Out-Null

Set-Location $ProjectPath

Copy-Item ".env" $target -ErrorAction SilentlyContinue
Copy-Item "docker-compose.yml" $target -ErrorAction SilentlyContinue
Copy-Item "nginx" (Join-Path $target "nginx") -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "storage" (Join-Path $target "storage") -Recurse -Force -ErrorAction SilentlyContinue

docker compose exec -T postgres pg_dump -U popiplug_user popiplug | Out-File -FilePath (Join-Path $target "postgres.sql") -Encoding utf8

Write-Host "Backup criado em $target" -ForegroundColor Green
