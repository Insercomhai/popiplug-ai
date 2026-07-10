# AI Model Hub Foundation

Mission 34A adds the centralized registry that describes every AI model PopiPlug AI can expose. It stores metadata only; AI routing and execution selection remain outside this mission.

## Database

The registry is backed by these Prisma models:

- `AiProvider`: supported provider metadata, auth/config shape, tags and supported categories.
- `ModelCategory`: model families such as text, image, video, audio, avatar, agent and local GPU.
- `AiModel`: model identity, provider/category links, status, credit cost, tags, languages, limits and URLs.
- `ModelVersion`: provider versions and release metadata.
- `ModelParameter`: typed input parameter definitions.
- `ModelPricing`: credit and currency pricing by billing unit.
- `ModelCapability` and `ModelCapabilityMap`: normalized capability taxonomy linked to models.
- `ModelStatus`: status history for changes to model availability.
- `ProviderHealth`: provider health snapshots, latency, uptime and error rate.

The migration seeds providers for OpenAI, Google AI, Anthropic, Stability AI, FLUX, Runway, Kling, Veo, PixVerse, Pika, Luma, Replicate, Together AI, Fireworks AI, DeepInfra, Fal AI, ComfyUI, Automatic1111 and Local GPU.

## API

Registry endpoints live under `/api/models`:

- `GET /api/models`: list models. Optional query filters: `status`, `provider`, `category`.
- `GET /api/models/:id`: fetch one model by ID or slug.
- `GET /api/models/categories`: list categories.
- `GET /api/models/providers`: list providers and latest health snapshot.
- `POST /api/models`: create a model registry record.
- `PUT /api/models/:id`: update a model registry record.
- `DELETE /api/models/:id`: delete a model registry record.

Provider and category admin helpers are also available:

- `POST /api/models/providers`
- `PUT /api/models/providers/:id`
- `DELETE /api/models/providers/:id`
- `POST /api/models/categories`
- `PUT /api/models/categories/:id`
- `DELETE /api/models/categories/:id`

Existing generation endpoints under `/api/models/flux`, `/api/models/kling`, `/api/models/wan` and prediction endpoints remain intact.

## Frontend

Public pages:

- `/models`: browsable model registry.
- `/models/[slug]`: model detail page with provider, category, status, capabilities, versions, parameters and pricing.

Admin pages:

- `/admin/models`: create, view and delete model registry records.
- `/admin/providers`: create, view and delete provider records.
- `/admin/model-categories`: create, view and delete model category records.

## Non-goal

Mission 34A does not implement model routing, fallback selection, provider execution, billing enforcement or job dispatch changes. Those should consume this registry in a later mission.
