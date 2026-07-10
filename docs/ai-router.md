# AI Router and Model Orchestration

Mission 34B makes the AI Router the control plane for AI execution in PopiPlug AI. App routes, public API jobs and Job Engine workers must call the router instead of provider adapters directly.

## Required Flow

1. User or API request enters PopiPlug AI.
2. AI Router receives the category, operation, payload and isolated context.
3. Provider selection applies provider priority, availability, requested provider and load-balancing order.
4. Model selection reads the Model Hub registry when available.
5. Execution happens through the selected provider adapter.
6. Fallback tries the next provider when an attempt fails.
7. Job Engine records queued/running/completed/failed state.
8. Storage captures generated outputs through the Job Engine completion path.
9. Response returns router trace, selected provider/model and attempt history.

## Router Components

- `AiRouter`: central orchestration service in `backend/src/services/ai-router.service.js`.
- Provider Manager: existing provider registry remains behind the router and exposes enabled providers by category.
- Load Balancer: provider order comes from priority and existing provider manager balance settings.
- Retry Engine: attempts are capped by `AI_ROUTER_MAX_RETRIES` and `AI_ROUTER_RETRY_HARD_LIMIT`.
- Cost Optimizer: `optimizer: "cost"` prefers the provider linked to the selected low-cost model.
- Latency Optimizer: `optimizer: "latency"` prefers providers with lower recorded latency.
- Health Monitor: every attempt updates in-memory health and writes `ProviderHealth` when a matching registry provider exists.

## Health Metrics

The router tracks:

- Availability
- Latency
- Error rate
- Queue time
- Runtime
- Success rate
- Timeout rate

## API

- `GET /api/router/status`
- `GET /api/router/providers`
- `GET /api/router/models`
- `POST /api/router/test`
- `POST /api/router/sync`

Additional operational endpoints:

- `GET /api/router/health`
- `GET /api/router/audit`

## Admin Pages

- `/admin/router`
- `/admin/router/health`
- `/admin/router/providers`
- `/admin/router/testing`

## Security

- API key isolation: public API keys are reduced to `apiKeyId` context; raw keys are never sent to providers.
- Provider isolation: providers receive sanitized payload/context and not platform secrets.
- Audit logs: router tests, syncs and execution attempts record audit/system log entries.
- Retry protection: retry count is bounded and cannot exceed the hard limit.
- Rate limiting: `/api/router` is mounted behind the existing AI rate limiter.

## Integration Rule

New AI features must call `executeAiRouter(category, operation, payload, context)`. Provider adapters may communicate with external providers only when invoked by the router through the Provider Manager.
