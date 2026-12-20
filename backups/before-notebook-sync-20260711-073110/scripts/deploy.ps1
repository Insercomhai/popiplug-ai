param(
  [string]$ProjectPath = "C:\apps\popiplug-ai",
  [switch]$SkipBackup
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (!(Test-Path $ProjectPath)) {
  throw "Projeto nao encontrado: $ProjectPath"
}

Set-Location $ProjectPath

if (!(Test-Path ".env")) {
  if (Test-Path ".env.example") {
    Copy-Item ".env.example" ".env"
    Write-Host ".env criado a partir de .env.example. Edite as senhas antes de producao." -ForegroundColor Yellow
  } else {
    throw ".env nao encontrado."
  }
}

if (!$SkipBackup -and (Test-Path ".\scripts\backup.ps1")) {
  & ".\scripts\backup.ps1" -ProjectPath $ProjectPath
}

docker compose config --quiet
docker compose pull popiplug-db redis
docker compose up -d --build --remove-orphans
docker compose ps
