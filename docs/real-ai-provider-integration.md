# Real AI Provider Production Integration

Mission 41 connects real provider execution through the existing platform flow:

AI Model Hub -> AI Router -> Job Engine -> Provider Adapter -> Media Pipeline -> Credits/Notifications.

No frontend code receives provider secrets. Provider credentials are read only from environment variables on the backend.

## Provider Architecture

`ProviderAdapter` wraps provider execution with:

- environment-only credential lookup
- secret masking
- request, response, and error logging
- timeout-compatible execution through router signals
- output URL validation that blocks private/local URLs
- usage and cost tracking hooks

Registered providers include OpenAI, Replicate, Stability AI, Fal AI, Google AI, Runway, Kling, PixVerse, ElevenLabs, Suno/Udio-ready music via custom HTTP, Custom HTTP, and local ComfyUI.

## Environment Variables

```env
OPENAI_API_KEY=
REPLICATE_API_TOKEN=
STABILITY_API_KEY=
FAL_API_KEY=
GOOGLE_AI_API_KEY=
RUNWAY_API_KEY=
KLING_API_KEY=
PIXVERSE_API_KEY=
ELEVENLABS_API_KEY=
COMFYUI_BASE_URL=
CUSTOM_AI_PROVIDER_URL=
CUSTOM_AI_PROVIDER_KEY=
PROVIDER_TIMEOUT_SECONDS=120
PROVIDER_MAX_RETRIES=2
PROVIDER_FALLBACK_ENABLED=true
PROVIDER_USAGE_TRACKING_ENABLED=true
PROVIDER_COST_TRACKING_ENABLED=true
```

## Provider Testing

Use:

- `GET /api/providers`
- `GET /api/providers/:id`
- `POST /api/providers/:id/test`
- `POST /api/providers/:id/sync-models`
- `GET /api/providers/:id/usage`
- `GET /api/providers/:id/errors`
- `GET /api/admin/providers`
- `PUT /api/admin/providers/:id`
- `POST /api/admin/providers/:id/enable`
- `POST /api/admin/providers/:id/disable`
- `POST /api/admin/providers/:id/test`

## Adding A Provider

Create an adapter with `ProviderAdapter`, register it in the relevant provider category, and expose only environment variable names in docs/config. The adapter must return validated output URLs and should provide model, operation, and type metadata.

## Failure Handling

The AI Router handles retry/fallback by trying eligible providers in priority order. Provider calls log request, response, and error records. Job Engine confirms credits on success and refunds on final failure through the existing job failure path.

## Production Checklist

1. Configure provider environment variables in `.env`.
2. Sync model registry through `/api/providers/:id/sync-models`.
3. Run provider tests from admin.
4. Confirm provider requests/responses/errors are being recorded.
5. Confirm generated media is finalized by the image/media worker pipeline.
6. Monitor provider usage, costs, failures, and router health.
