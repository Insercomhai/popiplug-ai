# Provider-Specific Webhooks and Polling

Mission 43 replaces generic async provider handling with provider-specific adapters for Replicate, Fal AI, Runway, Kling, PixVerse and ElevenLabs.

## Architecture

All async provider callbacks and polling responses still enter the existing Mission 42 flow:

Provider webhook or poll result -> `/api/providers/webhooks/:provider` or `/api/providers/jobs/:id/poll` -> provider-specific adapter -> normalized PopiPlug status -> Job Engine finalization -> Media Pipeline -> Credits confirmation or refund.

Adapters live in `backend/src/services/provider-webhook-adapters.service.js`. The generic async service calls `getProviderAsyncAdapter(provider)` before falling back to legacy generic parsing.

## Normalized Statuses

Every provider maps into one of these PopiPlug states:

- `queued`
- `starting`
- `processing`
- `succeeded`
- `failed`
- `cancelled`
- `expired`

Terminal `succeeded` jobs complete through the Job Engine. Terminal `failed`, `cancelled` and `expired` jobs fail through the Job Engine so credits can be refunded by the existing finalization flow.

## Environment Variables

```env
REPLICATE_WEBHOOK_SECRET=
FAL_WEBHOOK_SECRET=
RUNWAY_WEBHOOK_SECRET=
KLING_WEBHOOK_SECRET=
PIXVERSE_WEBHOOK_SECRET=
ELEVENLABS_WEBHOOK_SECRET=

REPLICATE_POLLING_ENABLED=true
FAL_POLLING_ENABLED=true
RUNWAY_POLLING_ENABLED=true
KLING_POLLING_ENABLED=true
PIXVERSE_POLLING_ENABLED=true
ELEVENLABS_POLLING_ENABLED=true
```

If a provider-specific webhook secret is not configured, signature validation is treated as optional. In production, configure provider secrets wherever the upstream provider supports signing.

## Signature Validation

Provider adapters validate HMAC SHA-256 signatures using:

```text
${timestamp}.${raw_json_payload}
```

Accepted signature formats include raw hex, `sha256=<hex>` and `v1,<hex>`. Timestamp replay validation uses `PROVIDER_WEBHOOK_REPLAY_WINDOW_SECONDS` from Mission 42.

## Provider Payloads

### Replicate

Webhook and polling payloads use prediction schema fields:

```json
{
  "id": "pred_123",
  "status": "succeeded",
  "output": ["https://cdn.example.com/output.webp"],
  "urls": { "get": "https://api.replicate.com/v1/predictions/pred_123" }
}
```

Outputs are extracted from `output` and stream URLs. Polling URL is extracted from `urls.get`.

### Fal AI

Fal queue payloads commonly use `request_id` and uppercase queue states:

```json
{
  "request_id": "fal_123",
  "status": "COMPLETED",
  "images": [{ "url": "https://cdn.example.com/fal.png" }],
  "status_url": "https://queue.fal.run/status/fal_123"
}
```

Outputs are extracted from `images`, `video`, `audio`, `url` and nested `output`.

### Runway

Runway task payloads may use `status` or `state` plus artifact arrays:

```json
{
  "id": "runway_123",
  "status": "SUCCEEDED",
  "output": [{ "url": "https://cdn.example.com/runway.mp4" }]
}
```

Outputs are extracted from `output`, `result` and `artifacts`.

### Kling

Kling task payloads use task-specific names:

```json
{
  "task_id": "kling_123",
  "task_status": "succeed",
  "task_result": {
    "videos": [{ "url": "https://cdn.example.com/kling.mp4" }]
  }
}
```

Outputs are extracted from `task_result.videos`, `task_result.video` and `task_result.url`.

### PixVerse

PixVerse payloads often nest task details under `data` and may use numeric statuses:

```json
{
  "data": {
    "task_id": "pix_123",
    "status": 5,
    "video_url": "https://cdn.example.com/pixverse.mp4"
  }
}
```

Status `5` maps to `succeeded`; `6` and `7` map to `failed`.

### ElevenLabs

ElevenLabs async audio payloads use history or generation identifiers:

```json
{
  "history_item_id": "el_123",
  "status": "done",
  "audio_url": "https://cdn.example.com/voice.mp3"
}
```

Outputs are extracted from `audio_url`, `output`, `result` and `history_item.audio_url`.

## Admin Views

Mission 43 adds these pages:

- `/admin/providers/webhooks`
- `/admin/providers/polling`
- `/admin/providers/jobs`
- `/admin/providers/errors`

The backing API endpoints are:

- `GET /api/admin/providers/webhooks`
- `GET /api/admin/providers/polling`
- `GET /api/admin/providers/jobs`
- `GET /api/admin/providers/errors`
- `POST /api/admin/providers/jobs/:id/retry`

## Troubleshooting

- Invalid signatures return `webhook_signature_invalid` or `webhook_timestamp_invalid`.
- Duplicate webhooks are ignored by provider event id and job/status idempotency.
- Missing polling URLs create a polling attempt with `poll_url_missing`.
- Provider terminal failures are normalized and sent through Job Engine failure handling.
- Output URLs are still validated by downstream provider result and media finalization rules from Missions 41 and 42.
