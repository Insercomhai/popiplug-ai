# PopiPlug AI Developer Platform

Base URL: `https://api.popiplug.com/api/v1`

## Authentication

Send your API key as either:

```http
Authorization: Bearer pp_test_xxx
```

or:

```http
X-API-Key: pp_test_xxx
```

API keys are shown only once. The backend stores only SHA-256 hashes.

## Error Format

```json
{
  "error": {
    "code": "insufficient_credits",
    "message": "Not enough credits to complete this request.",
    "request_id": "req_xxx"
  }
}
```

## Images API

`POST /api/v1/images/generations`

```json
{
  "prompt": "cinematic futuristic city",
  "model": "flux"
}
```

## Videos API

`POST /api/v1/videos/generations`
`POST /api/v1/videos/image-to-video`

## Voice API

`POST /api/v1/voice/text-to-speech`
`POST /api/v1/voice/clone`

## Music API

`POST /api/v1/music/generations`

## Avatar API

`POST /api/v1/avatar/talking-avatar`

## Jobs API

`GET /api/v1/jobs/:id`

## Models API

`GET /api/v1/models`

## Webhooks

Supported events:

- `job.created`
- `job.started`
- `job.completed`
- `job.failed`
- `credits.low`
- `payment.succeeded`
- `payment.failed`

Webhook payloads are queued in `ApiWebhookEvent`. Delivery workers can later sign payloads using HMAC SHA-256 with the endpoint secret.

## JavaScript SDK

```js
import { PopiPlugAI } from "@popiplug/sdk";

const client = new PopiPlugAI({ apiKey: process.env.POPIPLUG_API_KEY });
const image = await client.images.generate({
  prompt: "cinematic futuristic city",
  model: "flux"
});
```

## Python SDK

```python
from popiplug import PopiPlugAI

client = PopiPlugAI(api_key="YOUR_API_KEY")
image = client.images.generate(prompt="cinematic futuristic city", model="flux")
```

## Rate Limits and Credits

Every public API request validates the key, scopes, rate limits, daily quota, monthly quota and available credits. AI requests reserve credits before execution, charge credits on success and refund reserved credits on failure.
