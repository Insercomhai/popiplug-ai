# Lancamento PopiPlug AI

Este projeto deve ser publicado atras do Nginx Proxy Manager existente. O PopiPlug AI nao deve publicar portas 80 ou 443.

## Arquitetura de producao

| Camada | Servico | Porta interna | Publico |
| --- | --- | --- | --- |
| Frontend | popiplug-frontend | 3000 | via Nginx Proxy Manager |
| Backend API | popiplug-backend | 4000 | via Nginx Proxy Manager |
| PostgreSQL | popiplug-postgres | 5432 | nao publico |
| Redis | popiplug-redis | 6379 | nao publico |

## Subdominios principais

| Host | Encaminhamento |
| --- | --- |
| ai.popiplug.com | popiplug-frontend:3000 |
| api.popiplug.com | popiplug-backend:4000 |
| popiplug.com | popiplug-frontend:3000 |
| www.popiplug.com | popiplug-frontend:3000 |

## Deploy

```powershell
cd C:\apps\popiplug-ai
powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1
```

Deploy sem backup previo:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 -SkipBackup
```

## Validacao

```powershell
docker compose -f docker-compose.yml -f docker-compose.prod.yml config --quiet
docker compose ps
docker logs popiplug-frontend --tail 100
docker logs popiplug-backend --tail 100
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/health
```

## Nginx Proxy Manager

### ai.popiplug.com

- Forward Hostname/IP: `popiplug-frontend`
- Forward Port: `3000`
- Scheme: `http`
- Websockets Support: enabled
- Block Common Exploits: enabled
- SSL: Let's Encrypt enabled
- Force SSL: enabled
- HTTP/2 Support: enabled

### api.popiplug.com

- Forward Hostname/IP: `popiplug-backend`
- Forward Port: `4000`
- Scheme: `http`
- Websockets Support: enabled
- Block Common Exploits: enabled
- SSL: Let's Encrypt enabled
- Force SSL: enabled
- HTTP/2 Support: enabled

## SSL

Use Let's Encrypt pelo Nginx Proxy Manager. Nao monte certificados dentro dos containers do PopiPlug AI. A renovacao deve ficar centralizada no NPM existente.

## Monitoramento

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\monitor.ps1
```

Endpoints uteis:

- `GET https://api.popiplug.com/api/health`
- `GET https://api.popiplug.com/api/stream/jobs`
- `GET https://api.popiplug.com/api/security/logs`

## Backup

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\backup.ps1
```

O backup salva:

- dump PostgreSQL
- storage local
- docker-compose.yml
- .env.example
- copia privada do `.env` como `.env.private`
- status atual do compose

O diretorio padrao e `C:\apps\backups\popiplug-ai`.

## CI/CD

Workflow: `.github/workflows/ci-cd.yml`

O job `validate` executa:

- install backend
- syntax check backend
- install frontend
- build frontend
- docker compose config

O deploy remoto e manual via `workflow_dispatch` e exige secrets:

- `PRODUCTION_HOST`
- `PRODUCTION_USER`
- `PRODUCTION_SSH_KEY`

## Checklist de producao

1. DNS apontando para o servidor.
2. Nginx Proxy Manager com hosts `ai.popiplug.com` e `api.popiplug.com`.
3. SSL Let's Encrypt ativo e Force SSL ligado.
4. `.env` real criado somente no servidor.
5. `docker compose config --quiet` sem erro.
6. `docker compose up -d --build --force-recreate` executado.
7. Healthcheck da API retornando `status: ok`.
8. Backup manual testado.
9. Workflow CI/CD verde no GitHub.
10. Logs de backend/frontend revisados apos primeiro deploy.
