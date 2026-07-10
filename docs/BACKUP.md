# Backup e Restore

## Backup manual

```powershell
cd C:\apps\popiplug-ai
powershell -ExecutionPolicy Bypass -File .\scripts\backup.ps1
```

## Restore do banco

Pare somente os servicos que dependem do banco se necessario:

```powershell
docker compose stop backend frontend
Get-Content C:\apps\backups\popiplug-ai\YYYYMMDD-HHMMSS\postgres.sql | docker compose exec -T popiplug-db psql -U popiplug_user popiplug
docker compose up -d
```

## Restore de storage

```powershell
Copy-Item C:\apps\backups\popiplug-ai\YYYYMMDD-HHMMSS\storage C:\apps\popiplug-ai\storage -Recurse -Force
```

Nunca publique backups contendo `.env.private`.
