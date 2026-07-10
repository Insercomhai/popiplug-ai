# Monitoramento

## Comando local

```powershell
cd C:\apps\popiplug-ai
powershell -ExecutionPolicy Bypass -File .\scripts\monitor.ps1
```

## Healthcheck

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/health
```

## Logs

```powershell
docker logs popiplug-backend --tail 100
docker logs popiplug-frontend --tail 100
docker compose logs -f backend
```

## Alertas recomendados

- API health diferente de `ok`.
- Redis com status `error`.
- Banco com status `error`.
- `popiplug-backend` reiniciando.
- Uso de disco alto em `storage` e backups.
- Muitas respostas `rate_limited`, `waf_blocked`, `bot_blocked`.
