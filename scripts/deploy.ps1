param(
  [string]$ProjectPath = "C:\apps\popiplug-ai"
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

docker compose pull postgres redis nginx
docker compose up -d --build
docker compose ps
