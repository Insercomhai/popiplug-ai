param(
  [string]$ProjectPath = "C:\apps\popiplug-ai",
  [string]$BackupPath = "C:\apps\backups\popiplug-ai",
  [int]$RetentionDays = 14
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $BackupPath $timestamp
New-Item -ItemType Directory -Force -Path $target | Out-Null

Set-Location $ProjectPath

docker compose ps --status running | Out-File -FilePath (Join-Path $target "compose-status.txt") -Encoding utf8
Copy-Item "docker-compose.yml" $target -ErrorAction SilentlyContinue
Copy-Item ".env.example" $target -ErrorAction SilentlyContinue
Copy-Item ".env" (Join-Path $target ".env.private") -ErrorAction SilentlyContinue
Copy-Item "storage" (Join-Path $target "storage") -Recurse -Force -ErrorAction SilentlyContinue

docker compose exec -T popiplug-db pg_dump -U popiplug_user popiplug | Out-File -FilePath (Join-Path $target "postgres.sql") -Encoding utf8

Get-ChildItem -LiteralPath $BackupPath -Directory -ErrorAction SilentlyContinue |
  Where-Object { $_.CreationTime -lt (Get-Date).AddDays(-$RetentionDays) } |
  Remove-Item -Recurse -Force

Write-Host "Backup criado em $target" -ForegroundColor Green
