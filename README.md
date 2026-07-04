POPIPLUG AI - Estrutura Definitiva

Destino no Windows Server:
  C:\apps\popiplug-ai

Dominio principal:
  popiplug.com

Subdominios oficiais:

| Host | Uso |
| --- | --- |
| popiplug.com | Site publico principal |
| www.popiplug.com | Alias do site publico |
| ai.popiplug.com | Aplicacao frontend PopiPlug AI |
| api.popiplug.com | API backend Express |
| auth.popiplug.com | Autenticacao |
| account.popiplug.com | Conta do usuario |
| studio.popiplug.com | Studio/workspace |
| image.popiplug.com | Ferramentas de imagem |
| video.popiplug.com | Ferramentas de video |
| gallery.popiplug.com | Galeria/comunidade |
| marketplace.popiplug.com | Marketplace |
| admin.popiplug.com | Administracao |
| developers.popiplug.com | Portal de desenvolvedores |
| docs.popiplug.com | Documentacao |
| status.popiplug.com | Status da plataforma |
| cdn.popiplug.com | CDN publico |
| storage.popiplug.com | Storage/arquivos publicados |
| upload.popiplug.com | Uploads |
| billing.popiplug.com | Billing |
| plans.popiplug.com | Planos e precos |
| support.popiplug.com | Suporte |
| help.popiplug.com | Central de ajuda |

Subir o projeto:
  cd C:\apps\popiplug-ai
  copy .env.example .env
  notepad .env
  docker compose up -d --build --force-recreate

Comandos de teste:
  docker compose up -d --build --force-recreate
  docker compose ps
  docker logs popiplug-frontend --tail 100
  docker logs popiplug-backend --tail 100

URLs de teste oficiais:
  https://ai.popiplug.com
  https://api.popiplug.com/api/health

Arquitetura:
  Nginx Proxy Manager existente -> entrada HTTP/HTTPS publica
  frontend   -> Next.js na porta interna 3000
  backend    -> API Express na porta interna 4000
  postgres   -> banco de dados
  redis      -> fila/cache para jobs de render
  storage    -> uploads, renders e arquivos temporarios

Importante:
  O projeto PopiPlug AI nao publica portas 80 ou 443.
  O compose tambem nao sobe um nginx publico proprio.
  As portas publicas 80, 81 e 443 permanecem sob controle do Nginx Proxy Manager existente.

Nginx Proxy Manager:

ai.popiplug.com:
  Forward Hostname/IP: popiplug-frontend
  Forward Port: 3000
  Scheme: http
  SSL: ativar Let's Encrypt

api.popiplug.com:
  Forward Hostname/IP: popiplug-backend
  Forward Port: 4000
  Scheme: http
  SSL: ativar Let's Encrypt

CORS oficial do backend:
  https://ai.popiplug.com
  https://popiplug.com
  https://www.popiplug.com

Rotas principais:
  /                  -> frontend Next.js
  /dashboard          -> painel
  /tools/avatar-video -> ferramenta Avatar Video
  /api/health         -> saude real do backend
  /api/upload         -> upload de arquivos
  /api/jobs           -> criacao/listagem de jobs
  /api/render         -> fila de render
  /api/billing/plans  -> planos

Antes de producao:
  1. Trocar todos os placeholders no .env por valores reais.
  2. Nao commitar .env.
  3. Configurar os hosts no Nginx Proxy Manager existente.
  4. Configurar DNS dos subdominios para o servidor.
  5. Rodar primeira migration do Prisma quando o schema estiver fechado.
  6. Conectar auth, pagamentos e provedores de IA reais.

Comandos uteis:
  docker compose ps
  docker compose logs -f frontend
  docker compose logs -f backend
  docker compose down
  docker compose up -d --build --force-recreate
## Lancamento / Producao

Documentacao completa:

- `docs/LAUNCH.md`
- `docs/BACKUP.md`
- `docs/MONITORING.md`

Arquivos de producao adicionados:

- `docker-compose.prod.yml` - override de producao sem publicar portas 80/443.
- `.github/workflows/ci-cd.yml` - validacao CI e deploy manual opcional.
- `scripts/deploy.ps1` - backup opcional, validacao compose e deploy Docker.
- `scripts/backup.ps1` - dump PostgreSQL, storage e arquivos operacionais.
- `scripts/monitor.ps1` - status Docker, healthcheck e logs recentes.

Deploy recomendado:

```powershell
cd C:\apps\popiplug-ai
powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1
```

Validacao de producao:

```powershell
docker compose -f docker-compose.yml -f docker-compose.prod.yml config --quiet
docker compose ps
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/health
docker logs popiplug-frontend --tail 100
docker logs popiplug-backend --tail 100
```

Nginx Proxy Manager continua sendo o unico ponto publico para 80/443:

| Host | Forward Hostname/IP | Port | Scheme | SSL |
| --- | --- | --- | --- | --- |
| ai.popiplug.com | popiplug-frontend | 3000 | http | Let's Encrypt |
| api.popiplug.com | popiplug-backend | 4000 | http | Let's Encrypt |

Nao commitar `.env`, backups privados, dumps SQL ou arquivos de storage.

## AI Provider Manager

A plataforma usa uma camada desacoplada de provedores reais de IA. As ferramentas da interface chamam `POST /api/ai/generate`; o backend escolhe o provedor habilitado pela categoria, prioridade e ordem configurada por ambiente.

### Categorias

| Categoria | Providers atuais | Uso |
|---|---|---|
| Image | `replicate-flux`, `openai-image` | text-to-image, image-to-image, upscaler, controlnet |
| Video | `replicate-kling`, `replicate-wan` | text-to-video, image-to-video, video extend, camera/motion |
| Voice | `replicate-voice` | text-to-speech, voice clone, voice changer, dub |
| Music | `replicate-music` | music generator, background music, lyrics, sound effects |
| Avatar | `replicate-avatar` | avatar, talking avatar, influencer, presenter |
| Chat | `openai-chat` | LLM/chat |
| Translation | `openai-translation` | traducao |
| OCR | `openai-ocr` | extracao de texto |

Providers sem chave ou sem modelo ficam desabilitados. O sistema nao cria resultado simulado quando nao existe provedor real disponivel.

### Endpoints

- `GET /api/ai/providers` lista providers, status, prioridade e capacidades.
- `GET /api/ai/providers/logs` exibe logs recentes de execucao/falha.
- `POST /api/ai/generate` executa a ferramenta no provider configurado.

Exemplo:

```json
{
  "category": "image",
  "operation": "text-to-image",
  "prompt": "Produto premium em estudio fotografico",
  "aspectRatio": "1:1"
}
```

### Variaveis principais

Configure chaves reais somente no `.env` do servidor:

- `OPENAI_API_KEY`
- `REPLICATE_API_TOKEN`
- `AI_PROVIDER_TIMEOUT_MS`
- `AI_PROVIDER_BALANCE_STRATEGY`
- `AI_IMAGE_PROVIDER_ORDER`
- `AI_VIDEO_PROVIDER_ORDER`
- `AI_VOICE_PROVIDER_ORDER`
- `AI_MUSIC_PROVIDER_ORDER`
- `AI_AVATAR_PROVIDER_ORDER`
- `AI_CHAT_PROVIDER_ORDER`
- `REPLICATE_FLUX_MODEL`
- `REPLICATE_KLING_MODEL`
- `REPLICATE_WAN_MODEL`
- `REPLICATE_VOICE_MODEL`
- `REPLICATE_MUSIC_MODEL`
- `REPLICATE_AVATAR_MODEL`

### Testes

```bash
cd backend
npm test
```

Os testes cobrem prioridade, fallback automatico, provider desabilitado e timeout.

## Billing, pagamentos e créditos

O PopiPlug AI possui billing em modo sandbox/teste com créditos, planos, pacotes avulsos, assinaturas e webhooks idempotentes.

### Endpoints de billing

- `GET /api/billing/plans` lista planos e pacotes de créditos.
- `GET /api/billing/credits` retorna saldo, reserva e disponível do usuário autenticado.
- `GET /api/billing/history` retorna pagamentos, faturas, assinaturas e histórico de créditos.
- `POST /api/billing/checkout` cria checkout Stripe em modo teste.
- `POST /api/billing/webhooks/stripe` recebe eventos Stripe com validação de assinatura.
- `POST /api/billing/webhooks/paypal` está reservado até configurar validação PayPal real.
- `POST /api/billing/subscription/cancel` marca assinatura Stripe para cancelamento no fim do período.
- `POST /api/billing/subscription/change` inicia checkout para troca de plano.
- `GET /api/billing/admin/payments` lista pagamentos para admins em `ADMIN_EMAILS`.
- `GET /api/billing/admin/coupons` lista cupons.
- `POST /api/billing/admin/coupons` cria cupons.
- `POST /api/billing/admin/refund` registra reembolso manual em créditos.

### Segurança de billing

- Chaves ficam somente no `.env` do backend.
- Webhook Stripe exige `STRIPE_WEBHOOK_SECRET` e assinatura válida.
- Webhooks usam `WebhookEvent.providerEventId` para idempotência.
- Geração de IA em `/api/ai/generate` exige autenticação e saldo suficiente.
- `/api/render` reserva créditos ao criar job; jobs Replicate confirmam débito ao concluir e liberam reserva se falharem.

### Variáveis de ambiente

```env
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_BASIC=
STRIPE_PRICE_PRO=
STRIPE_PRICE_PREMIUM=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_WEBHOOK_ID=
BILLING_CURRENCY=USD
FREE_TRIAL_CREDITS=20
ADMIN_EMAILS=admin@popiplug.com
```

### Teste sandbox

```bash
cd backend
npx prisma migrate deploy
npm test
```

Use o Stripe CLI em modo teste para encaminhar webhooks para `https://api.popiplug.com/api/billing/webhooks/stripe` ou para o backend local durante homologacao.

## Autenticacao e gerenciamento de contas

O PopiPlug AI usa access token JWT de curta duracao, refresh token com rotacao, sessoes persistentes e auditoria de seguranca.

### Fluxo

1. `POST /api/auth/register` cria conta com senha bcrypt, sessao e tokens.
2. `POST /api/auth/login` valida senha, bloqueia força bruta e registra historico.
3. `POST /api/auth/refresh` rotaciona refresh token e emite novo access token.
4. `POST /api/auth/logout` revoga sessao atual e coloca access token em blacklist.
5. `POST /api/auth/logout-all` revoga todas as sessoes e refresh tokens do usuario.

### Endpoints principais

- `GET /api/auth/profile`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/refresh`
- `GET /api/auth/sessions`
- `DELETE /api/auth/sessions/:id`
- `POST /api/auth/2fa/setup`
- `POST /api/auth/2fa/verify`
- `POST /api/auth/oauth/google`
- `POST /api/auth/oauth/apple`
- `POST /api/auth/oauth/facebook`
- `POST /api/auth/oauth/github`
- `POST /api/auth/oauth/microsoft`
- `GET /api/auth/admin/security`

### Banco de dados

Foram adicionados modelos para `AuthSession`, `RefreshToken`, `OAuthAccount`, `EmailVerification`, `PasswordReset`, `TwoFactor`, `LoginHistory`, `Device`, `SecurityLog` e `TokenBlacklist`.

### OAuth

Cada provedor usa variaveis independentes. Os endpoints retornam URL de autorizacao quando as credenciais estiverem configuradas. A troca final de code por token deve ser validada por provedor antes de liberar producao social real.

### 2FA

`POST /api/auth/2fa/setup` gera segredo TOTP e codigos de recuperacao. `POST /api/auth/2fa/verify` ativa o 2FA apos validar codigo de seis digitos.

### Variaveis

```env
JWT_SECRET=
JWT_REFRESH_SECRET=
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=30d
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
APPLE_CLIENT_ID=
APPLE_CLIENT_SECRET=
FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
```

### Testes

```bash
cd backend
npm test
```

Antes de subir producao, executar migrations e validar SMTP/OAuth reais em ambiente de homologacao.

### Complementos enterprise de autenticacao

A camada de autenticacao tambem inclui:

- Cookies HTTP-only opcionais para `popiplug_access_token` e `popiplug_refresh_token`.
- Cookie `popiplug_csrf` e validacao `X-CSRF-Token` para chamadas mutaveis autenticadas por cookie.
- `POST /api/auth/change-password` como endpoint direto alem de `/api/auth/security/change-password`.
- `POST /api/auth/change-email` com reverificacao obrigatoria.
- `DELETE /api/auth/account` para exclusao logica de conta e revogacao de sessoes.
- `GET /api/auth/devices` para listar dispositivos conectados.
- `DELETE /api/auth/devices/:id` para remover dispositivo e revogar sessoes associadas.
- `POST /api/auth/2fa/disable` para desativar TOTP com senha atual.
- Campos de perfil `username`, `timezone`, `avatarUrl`, `locale`, `theme` e `preferences`.
- Rastreamento de device com browser, sistema operacional, IP, pais, status e ultimo acesso.

Variaveis adicionais:

```env
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=30d
AUTH_COOKIE_DOMAIN=
AUTH_COOKIE_SAMESITE=Lax
```

## Marketplace PopiPlug AI

O marketplace permite publicar, revisar, comprar, favoritar, avaliar, reportar e baixar assets de IA usando creditos da plataforma.

### Categorias iniciais

Image Prompts, Video Prompts, LoRA, Checkpoints, Styles, AI Templates, Avatar Presets, Voice Presets, Music Presets, Workflows e Developer Assets.

### Modelos de banco

- `MarketplaceCategory`
- `MarketplaceItem`
- `MarketplacePurchase`
- `MarketplaceReview`
- `MarketplaceFavorite`
- `MarketplaceDownload`
- `MarketplaceReport`
- `CreatorProfile`
- `AssetFile`
- `AssetVersion`

### Endpoints

- `GET /api/marketplace/items`
- `GET /api/marketplace/items/:id`
- `POST /api/marketplace/items`
- `PUT /api/marketplace/items/:id`
- `DELETE /api/marketplace/items/:id`
- `POST /api/marketplace/items/:id/purchase`
- `POST /api/marketplace/items/:id/download`
- `POST /api/marketplace/items/:id/favorite`
- `POST /api/marketplace/items/:id/review`
- `POST /api/marketplace/items/:id/report`
- `GET /api/marketplace/categories`
- `GET /api/marketplace/creator/:id`
- `GET /api/marketplace/my-items`
- `GET /api/marketplace/my-purchases`
- `GET /api/marketplace/admin/items`
- `POST /api/marketplace/admin/items/:id/moderate`
- `GET /api/marketplace/admin/reviews`
- `GET /api/marketplace/admin/reports`

### Fluxo de compra

1. Usuario autenticado solicita compra.
2. API valida status do item.
3. API verifica compra duplicada por `itemId + buyerId`.
4. API valida saldo de creditos.
5. Debita creditos e grava `CreditLedger`.
6. Cria `MarketplacePurchase`.
7. Libera download/autorizacao de uso.

Tudo ocorre em transacao Prisma para evitar debito sem acesso.

### Upload e seguranca

Uploads sao representados por `AssetFile` privado e passam por validacao de MIME e tamanho. Arquivos privados nao devem ser servidos diretamente; downloads passam por `/api/marketplace/items/:id/download`, que registra auditoria e pode ser ligado a URL assinada do storage.

### Moderacao admin

Admins podem aprovar, rejeitar, remover e destacar itens via `/api/marketplace/admin/items/:id/moderate`. Reports e reviews possuem endpoints administrativos dedicados.

### Variaveis

```env
MARKETPLACE_UPLOAD_MAX_MB=250
MARKETPLACE_COMMISSION_PERCENT=20
MARKETPLACE_ENABLE_USER_UPLOADS=true
MARKETPLACE_REQUIRE_APPROVAL=true
MARKETPLACE_STORAGE_PROVIDER=local-private
```

## Admin Panel

PopiPlug AI includes a protected administration layer under `/api/admin` and `/admin`.

### Roles

| Role | Purpose |
| --- | --- |
| Owner | Full platform control. Bootstrapped from the first `ADMIN_EMAILS` account. |
| Super Admin | Full platform control for trusted operators. |
| Admin | Operational management for users, credits, payments, AI, marketplace and community. |
| Moderator | Marketplace, community, reports and moderation queues. |
| Support | User, sessions, devices, logs and audit support workflows. |
| Finance | Payments, subscriptions, credits and revenue analytics. |
| Developer | AI providers, models, health, logs and platform settings. |

### Security Model

Admin routes require a valid authenticated user and RBAC permission checks. `ADMIN_EMAILS` acts as the bootstrap allowlist and creates an `AdminUser` record on first admin access. Optional hardening is available through `ADMIN_REQUIRE_2FA`, `ADMIN_IP_ALLOWLIST`, and `ADMIN_SESSION_EXPIRES`. Every sensitive action writes an `AdminAuditLog` entry with admin id, action, target, before/after data, IP address and user agent.

### API Endpoints

- `GET /api/admin/overview`
- `GET /api/admin/users`
- `GET /api/admin/users/:id`
- `PUT /api/admin/users/:id`
- `POST /api/admin/users/:id/ban`
- `POST /api/admin/users/:id/unban`
- `GET /api/admin/payments`
- `GET /api/admin/subscriptions`
- `GET /api/admin/credits`
- `POST /api/admin/credits/adjust`
- `GET /api/admin/ai/providers`
- `PUT /api/admin/ai/providers/:id`
- `GET /api/admin/ai/models`
- `PUT /api/admin/ai/models/:id`
- `GET /api/admin/marketplace/items`
- `POST /api/admin/marketplace/items/:id/approve`
- `POST /api/admin/marketplace/items/:id/reject`
- `GET /api/admin/community/posts`
- `POST /api/admin/community/posts/:id/hide`
- `POST /api/admin/community/posts/:id/restore`
- `GET /api/admin/reports`
- `POST /api/admin/reports/:id/resolve`
- `GET /api/admin/logs`
- `GET /api/admin/audit`
- `GET /api/admin/analytics`
- `GET /api/admin/health`
- `GET /api/admin/settings`
- `PUT /api/admin/settings`

### Frontend Pages

Admin pages are available at `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/payments`, `/admin/subscriptions`, `/admin/credits`, `/admin/ai-providers`, `/admin/models`, `/admin/marketplace`, `/admin/community`, `/admin/reports`, `/admin/moderation`, `/admin/logs`, `/admin/audit`, `/admin/analytics`, `/admin/health`, and `/admin/settings`.

### Environment Variables

```env
ADMIN_EMAILS=owner@popiplug.com
ADMIN_REQUIRE_2FA=false
ADMIN_SESSION_EXPIRES=8h
ADMIN_AUDIT_LOG_RETENTION_DAYS=365
ADMIN_IP_ALLOWLIST=
```

### Operational Workflow

1. Configure `ADMIN_EMAILS` in `.env` with trusted accounts only.
2. Require 2FA before production by setting `ADMIN_REQUIRE_2FA=true`.
3. Optionally restrict office/VPN IPs with `ADMIN_IP_ALLOWLIST`.
4. Apply Prisma migrations before deployment.
5. Monitor `/admin/audit`, `/admin/logs`, and `/admin/health` after launch.

## Analytics and Monitoring

PopiPlug AI includes a privacy-safe analytics and monitoring layer under `/api/analytics` and `/admin/analytics`.

### Architecture

- `AnalyticsEvent` stores sanitized product events with optional authenticated `userId`, hashed session id and hashed IP.
- `AnalyticsPerformance` stores slow API/frontend timings and status codes.
- `AnalyticsError` stores backend error metadata without request bodies or secrets.
- `SystemHealthSnapshot` stores database, Redis, queue, storage, provider and API health snapshots.
- Summary tables (`AnalyticsDailySummary`, `AnalyticsAiUsage`, `AnalyticsRevenue`, `AnalyticsMarketplace`, `AnalyticsCommunity`, `UserActivitySummary`) prepare the platform for scheduled rollups.

### Admin API

All read endpoints require admin authentication and `analytics.read` permission:

- `GET /api/analytics/overview`
- `GET /api/analytics/users`
- `GET /api/analytics/revenue`
- `GET /api/analytics/credits`
- `GET /api/analytics/ai-usage`
- `GET /api/analytics/marketplace`
- `GET /api/analytics/community`
- `GET /api/analytics/performance`
- `GET /api/analytics/errors`
- `GET /api/analytics/health`

Event collection is available through `POST /api/analytics/events`. Only allowlisted event names are accepted and metadata is sanitized before storage.

### Metrics Tracked

- Users: total, new, active, returning, churn and login frequency.
- Revenue: total revenue, MRR baseline, subscriptions, cancellations, credit purchases, failed payments and refunds.
- Credits: sold, used, refunded, expired placeholder and average credits per user.
- AI usage: jobs by category, failed jobs, processing time, provider usage and provider errors.
- Marketplace: created, approved, rejected, sales, downloads, reviews, reports and top assets.
- Community: posts, likes, comments, shares, reports, follows and future trending structures.
- Performance: API response time, frontend load time, backend errors, queue, Redis, database, storage and Nginx status structure.
- Health: database latency, Redis configuration, queue name, storage availability, provider status and alerts.

### Alerts

Alerts are logged internally first. The structure supports API down, database down, Redis down, queue stuck, AI provider failures, high error rate, payment webhook failure, disk/storage warning and SSL warning. External delivery can later use `ALERT_WEBHOOK_URL` for Slack, Discord, email or generic webhooks.

### Privacy

Analytics never stores raw IP addresses. IP/session identifiers are hashed with `ANALYTICS_HASH_SALT` or the JWT secret. Metadata removes sensitive keys such as email, password, tokens, secrets, cookies and card data. Deleted accounts are excluded from active user counts, and retention cleanup is available through the analytics cleanup service.

### Environment Variables

```env
ANALYTICS_ENABLED=true
ANALYTICS_RETENTION_DAYS=365
ANALYTICS_HASH_SALT=
ANALYTICS_SLOW_REQUEST_MS=1000
MONITORING_ENABLED=true
HEALTH_SNAPSHOT_INTERVAL=5m
ALERTS_ENABLED=false
ALERT_WEBHOOK_URL=
```

### Admin Pages

- `/admin/analytics`
- `/admin/analytics/users`
- `/admin/analytics/revenue`
- `/admin/analytics/credits`
- `/admin/analytics/ai`
- `/admin/analytics/marketplace`
- `/admin/analytics/community`
- `/admin/analytics/performance`
- `/admin/analytics/errors`
- `/admin/health`

## Developer Platform and Public API

PopiPlug AI exposes a versioned developer platform for external integrations.

### Developer Dashboard

Authenticated users can manage apps, API keys, usage, logs, webhooks and API billing from:

- `/developers`
- `/developers/docs`
- `/developers/playground`
- `/developers/api-keys`
- `/developers/apps`
- `/developers/usage`
- `/developers/logs`
- `/developers/webhooks`
- `/developers/billing`

### Developer API

- `POST /api/developer/apps`
- `GET /api/developer/apps`
- `GET /api/developer/apps/:id`
- `PUT /api/developer/apps/:id`
- `DELETE /api/developer/apps/:id`
- `POST /api/developer/api-keys`
- `GET /api/developer/api-keys`
- `DELETE /api/developer/api-keys/:id`
- `GET /api/developer/usage`
- `GET /api/developer/logs`
- `GET /api/developer/webhooks`
- `POST /api/developer/webhooks`
- `PUT /api/developer/webhooks/:id`
- `DELETE /api/developer/webhooks/:id`

### Public API v1

All public API routes require an API key through `Authorization: Bearer <key>` or `X-API-Key`.

- `POST /api/v1/images/generations`
- `POST /api/v1/images/edits`
- `POST /api/v1/images/upscale`
- `POST /api/v1/videos/generations`
- `POST /api/v1/videos/image-to-video`
- `POST /api/v1/voice/text-to-speech`
- `POST /api/v1/voice/clone`
- `POST /api/v1/music/generations`
- `POST /api/v1/avatar/talking-avatar`
- `GET /api/v1/jobs/:id`
- `GET /api/v1/models`
- `GET /api/v1/webhooks`

### API Key Security

API keys are generated with the configured prefix, displayed once, stored only as SHA-256 hashes, support scopes, expiration, revocation, IP allowlist and domain allowlist. Every public API request is logged in `ApiRequest` and aggregated in `ApiKeyUsage`.

### Rate Limits and Billing

The public API enforces per-minute rate limits, daily quota and monthly quota per API key. AI requests reserve credits before provider execution, charge credits after success and refund reserved credits on failure. Usage billing records are stored in `ApiUsageBilling`.

### Webhooks

Developers can register HTTPS webhook endpoints for:

- `job.created`
- `job.started`
- `job.completed`
- `job.failed`
- `credits.low`
- `payment.succeeded`
- `payment.failed`

Payload signing uses HMAC SHA-256 format: `t=<timestamp>,v1=<signature>`. Delivery events are stored in `ApiWebhookEvent`; an external worker can later perform retries based on `WEBHOOK_RETRY_ATTEMPTS`.

### SDK Examples

JavaScript SDK skeleton: `sdks/javascript`.
Python SDK skeleton: `sdks/python`.

```js
import { PopiPlugAI } from "@popiplug/sdk";
const client = new PopiPlugAI({ apiKey: process.env.POPIPLUG_API_KEY });
const image = await client.images.generate({ prompt: "cinematic futuristic city", model: "flux" });
```

```python
from popiplug import PopiPlugAI
client = PopiPlugAI(api_key="YOUR_API_KEY")
image = client.images.generate(prompt="cinematic futuristic city", model="flux")
```

### Public API Errors

```json
{
  "error": {
    "code": "insufficient_credits",
    "message": "Not enough credits to complete this request.",
    "request_id": "req_xxx"
  }
}
```

### Environment Variables

```env
PUBLIC_API_ENABLED=true
PUBLIC_API_RATE_LIMIT_PER_MINUTE=60
PUBLIC_API_DEFAULT_MONTHLY_QUOTA=10000
PUBLIC_API_DAILY_QUOTA=1000
API_KEY_PREFIX=pp_test
WEBHOOK_RETRY_ATTEMPTS=3
WEBHOOK_SIGNING_SECRET=
SDK_DOCS_ENABLED=true
```

## AI Job Engine

PopiPlug AI now uses a modular Job Engine for asynchronous AI processing across image, video, voice, music, avatar, chat, agents and background tasks.

### Lifecycle

Jobs move through: `queued`, `waiting`, `scheduled`, `running`, `completed`, `failed`, `cancelled`, `expired`, `refunded`.

Every lifecycle change can emit a `JobEvent` and `JobLog` entry. Supported events include `job.created`, `job.queued`, `job.started`, `job.progress`, `job.completed`, `job.failed`, `job.retry`, `job.cancelled`, `job.refunded`, and `job.deleted`.

### Queue Architecture

The queue service supports Redis sorted-set priority queues plus delayed, retry, dead-letter and cancellation queues:

- main queue: `REDIS_QUEUE_NAME`
- delayed queue: `<queue>:delayed`
- retry queue: `<queue>:retry`
- dead-letter queue: `<queue>:dead`
- cancellation queue: `<queue>:cancel`

Priorities are `critical`, `high`, `normal`, `low`, and `background`. Premium plans are normalized to higher priority when no explicit priority is provided.

### Worker Architecture

Workers are stateless and horizontally scalable. Skeleton workers exist for image, video, voice, music, avatar, chat, agent, cleanup, notification, webhook and analytics. Workers heartbeat into `WorkerNode`, update job state, call the AI Provider Manager, record provider metrics, write outputs and retry/refund on failure.

### API Endpoints

- `POST /api/jobs`
- `GET /api/jobs`
- `GET /api/jobs/:id`
- `DELETE /api/jobs/:id`
- `POST /api/jobs/:id/cancel`
- `POST /api/jobs/:id/retry`
- `GET /api/jobs/:id/logs`
- `GET /api/jobs/:id/events`
- `GET /api/jobs/:id/output`
- `GET /api/stream/jobs/:id` for Server-Sent Events progress updates

### Admin Pages

- `/admin/jobs`
- `/admin/jobs/[id]`
- `/admin/workers`
- `/admin/queues`
- `/admin/providers`
- `/admin/job-metrics`
- `/admin/failures`

### User Dashboard Pages

- `/dashboard/jobs`
- `/dashboard/history`
- `/dashboard/running`
- `/dashboard/completed`
- `/dashboard/failed`

### Failure Recovery

The engine supports idempotency keys, automatic retries with exponential backoff, dead-letter queue entries, cancellation queue entries, provider fallback through the AI Provider Manager, credit reservation/charge/refund, provider metrics and webhook event queueing.

### Environment Variables

```env
QUEUE_PROVIDER=redis
REDIS_QUEUE_NAME=popiplug:jobs
MAX_CONCURRENT_JOBS=5
MAX_JOB_RETRIES=3
JOB_TIMEOUT_SECONDS=900
WORKER_HEARTBEAT_SECONDS=30
ENABLE_JOB_EVENTS=true
ENABLE_WEBSOCKETS=false
ENABLE_PROVIDER_FALLBACK=true
```

## Storage and Media Library

PopiPlug AI includes an official media backbone for uploaded files, generated outputs, marketplace assets, community media, prompt attachments, thumbnails and previews.

### Architecture

The media system stores metadata in `MediaFile`, organizes files with `MediaFolder`, labels them with `MediaTag`, tracks usage in `MediaUsage`, stores versions/thumbnails, and records access/deletion audit logs. `StorageProvider` keeps provider configuration metadata.

### Providers

The abstraction currently implements local storage and exposes provider configuration points for S3, Cloudflare R2, MinIO, Google Cloud Storage and Azure Blob Storage. Private media is stored under `storage/media` and is not served directly by Express. Public legacy uploads/renders remain available under `/storage/uploads` and `/storage/renders`.

### API Endpoints

- `GET /api/media/files`
- `GET /api/media/files/:id`
- `POST /api/media/upload`
- `POST /api/media/upload-url`
- `POST /api/media/files/:id/download-url`
- `PUT /api/media/files/:id`
- `DELETE /api/media/files/:id`
- `POST /api/media/folders`
- `GET /api/media/folders`
- `PUT /api/media/folders/:id`
- `DELETE /api/media/folders/:id`
- `POST /api/media/files/:id/tags`
- `DELETE /api/media/files/:id/tags/:tagId`
- `GET /api/media/usage`

### Visibility

Supported visibility values: `private`, `public`, `unlisted`, `marketplace`, `community`, `admin_only`. Default is `private`.

### Security

Uploads validate MIME type, extension, file size, duplicate checksum and path traversal. Signed URLs use HMAC and expiration. Private files require ownership checks. Access and deletion actions are logged.

### Job Integration

The Job Engine records generated output URLs as private `MediaFile` rows with `MediaUsage` linked to the job. This makes generated assets traceable through the media library.

### Environment Variables

```env
STORAGE_PROVIDER=local
STORAGE_LOCAL_PATH=/app/storage
STORAGE_PUBLIC_BASE_URL=/storage
S3_BUCKET=
S3_REGION=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_ENDPOINT=
R2_ACCOUNT_ID=
R2_BUCKET=
MEDIA_MAX_UPLOAD_MB=250
MEDIA_SIGNED_URL_EXPIRES_SECONDS=900
MEDIA_ENABLE_THUMBNAILS=true
MEDIA_ENABLE_TRASH=true
```

### Migration to Cloud Storage

Keep `MediaFile.storageKey` stable and switch `STORAGE_PROVIDER` plus bucket credentials. Local files can be copied to the cloud bucket preserving keys, then signed URL generation can be replaced by the provider-specific signer.

## Notifications and Communication

PopiPlug AI now has a centralized communication layer for in-app notifications, email-ready delivery, real-time unread updates, job status alerts, billing/security/marketplace/community events and admin announcements.

### Architecture

Notifications are stored in `Notification`, user preferences in `NotificationPreference`, delivery attempts in `NotificationDeliveryLog`, email attempts in `EmailLog`, templates/channels in `NotificationTemplate` and `NotificationChannel`, and platform messages in `SystemAnnouncement`. All notification records belong to a user, while admin announcements are linked to an admin user and audited through admin action logs.

### API Endpoints

- `GET /api/notifications`
- `GET /api/notifications/unread-count`
- `POST /api/notifications/:id/read`
- `POST /api/notifications/read-all`
- `DELETE /api/notifications/:id`
- `GET /api/notifications/preferences`
- `PUT /api/notifications/preferences`
- `GET /api/notifications/stream`
- `POST /api/admin/notifications/send`
- `GET /api/admin/notifications/logs`
- `GET /api/admin/announcements`
- `POST /api/admin/announcements`
- `PUT /api/admin/announcements/:id`
- `DELETE /api/admin/announcements/:id`
- `GET /api/admin/email-logs`
- `POST /api/admin/email-logs/retry`

### Real-Time Flow

`GET /api/notifications/stream` uses Server-Sent Events to push unread-count changes. The frontend can still poll `/api/notifications/unread-count` as a fallback. Job Engine events call the notification service when jobs start, complete, fail, are cancelled or refund credits.

### Preference Rules

Users can disable job, billing, marketplace, community, product and announcement emails. Critical security emails remain enabled. Email delivery is disabled by default until a real SMTP/API transport is configured.

### Security

All user notification endpoints require authentication and enforce ownership. Admin send, announcements and email retries require admin permissions and create audit logs. Templates are sanitized before storage/sending, and delivery logs hash recipient addresses instead of storing raw email targets.

### Environment Variables

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
EMAIL_PROVIDER=smtp
NOTIFICATIONS_ENABLED=true
REALTIME_NOTIFICATIONS_ENABLED=true
EMAIL_NOTIFICATIONS_ENABLED=false
EMAIL_RETRY_ATTEMPTS=3
ANNOUNCEMENTS_ENABLED=true
```
