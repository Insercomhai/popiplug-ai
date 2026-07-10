# Provider Webhooks & Async Polling

Mission 42 makes long-running provider jobs independent from the original HTTP request. Providers may return a final output immediately, return a prediction/job id, send a webhook later, or require polling until completion.

## Architecture

The flow remains:

AI Model Hub -> AI Router -> Job Engine -> Provider Adapter -> Provider Async Job -> Webhook/Polling -> Result Finalizer -> Job Engine -> Media Pipeline -> Credits/Notifications.

When a provider returns a non-terminal prediction id, Job Engine keeps the platform job in `running` and creates a `provider_async_jobs` record. The job is finalized later by webhook ingestion, polling, or timeout expiration.

## Webhook Setup

Endpoint:

```http
POST /api/providers/webhooks/:provider
```

Supported signature headers:

- `x-provider-signature`
- `x-signature`
- `replicate-signature`

Supported timestamp headers:

- `x-provider-timestamp`
- `x-signature-timestamp`
- `replicate-timestamp`

Signatures use `sha256` HMAC over `${timestamp}.${rawJsonPayload}` with the provider webhook secret.

## Polling Setup

Endpoints:

- `GET /api/providers/jobs/:id/status`
- `POST /api/providers/jobs/:id/poll`
- `POST /api/admin/providers/jobs/:id/retry`
- `GET /api/admin/providers/webhooks`
- `GET /api/admin/providers/polling`

Workers:

- `provider-polling-worker.js`
- `provider-webhook-worker.js`
- `provider-result-finalizer.js`
- `provider-timeout-worker.js`

## Status Mapping

Provider statuses are normalized to:

- `queued`
- `starting`
- `processing`
- `succeeded`
- `failed`
- `cancelled`
- `expired`

Terminal success calls Job Engine completion. Terminal failure/cancel/expiry calls Job Engine failure, which handles retries or refund on final failure.

## Idempotency Rules

Webhook events are deduplicated by provider and provider event id. Async provider jobs are unique by provider plus provider job id. Duplicate webhooks return success without re-finalizing.

## Environment Variables

```env
PROVIDER_WEBHOOKS_ENABLED=true
PROVIDER_WEBHOOK_MAX_PAYLOAD_MB=5
PROVIDER_WEBHOOK_REPLAY_WINDOW_SECONDS=300
PROVIDER_POLLING_ENABLED=true
PROVIDER_POLLING_INTERVAL_SECONDS=30
PROVIDER_POLLING_MAX_ATTEMPTS=120
PROVIDER_JOB_TIMEOUT_SECONDS=3600
REPLICATE_WEBHOOK_SECRET=
RUNWAY_WEBHOOK_SECRET=
KLING_WEBHOOK_SECRET=
PIXVERSE_WEBHOOK_SECRET=
FAL_WEBHOOK_SECRET=
```

## Troubleshooting

- Invalid signature: confirm webhook secret, timestamp, and raw JSON payload match provider settings.
- Duplicate webhook: event was already processed and safely ignored.
- Poll URL missing: provider did not return a polling URL; configure webhook or provider adapter mapping.
- Expired job: provider did not complete within `PROVIDER_JOB_TIMEOUT_SECONDS`.
