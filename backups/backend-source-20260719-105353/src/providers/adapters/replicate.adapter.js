import { getProviderCredential, ProviderAdapter } from '../../services/provider-adapter.service.js';

const REPLICATE_API_URL = 'https://api.replicate.com/v1';

function splitModel(model) {
  const [owner, name] = String(model || '').split('/');
  if (!owner || !name) throw Object.assign(new Error('Invalid Replicate model slug. Use owner/model-name.'), { statusCode: 500, code: 'replicate_model_invalid' });
  return { owner, name };
}

function normalizeError(body = {}, status = 500) {
  const providerMessage = body.detail || body.error || body.message || `Replicate request failed with status ${status}`;
  const code = status === 401 || status === 403 ? 'replicate_auth_failed' : status === 429 ? 'replicate_rate_limited' : 'replicate_request_failed';
  return Object.assign(new Error(providerMessage), { statusCode: status >= 500 ? 503 : status, code, providerMessage });
}

function normalizeInput(payload = {}, defaults = {}) {
  const input = { ...defaults, ...(payload.input || {}), prompt: payload.prompt || payload.description || defaults.prompt };
  if (payload.negativePrompt) input.negative_prompt = payload.negativePrompt;
  if (payload.image || payload.imageUrl) input.image = payload.image || payload.imageUrl;
  if (payload.video || payload.videoUrl) input.video = payload.video || payload.videoUrl;
  if (payload.audio || payload.audioUrl) input.audio = payload.audio || payload.audioUrl;
  if (payload.aspectRatio) input.aspect_ratio = payload.aspectRatio;
  if (payload.duration) input.duration = Number(payload.duration);
  return input;
}

export function createReplicateProvider({ id, name, category, model, defaults = {}, priority = 50, capabilities = [] }) {
  return new ProviderAdapter({ id, provider: 'replicate', name, category, model, priority, capabilities, async execute({ payload, signal, adapter }) {
    const { owner, name: modelName } = splitModel(adapter.model);
    const headers = { Authorization: `Bearer ${getProviderCredential('replicate')}`, 'Content-Type': 'application/json' };
    if (payload.wait === true) headers.Prefer = 'wait';
    const response = await fetch(`${REPLICATE_API_URL}/models/${owner}/${modelName}/predictions`, { method: 'POST', signal, headers, body: JSON.stringify({ input: normalizeInput(payload, defaults), webhook: payload.webhook || process.env.REPLICATE_WEBHOOK_URL || undefined, webhook_events_filter: payload.webhook || process.env.REPLICATE_WEBHOOK_URL ? ['completed'] : undefined }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw normalizeError(body, response.status);
    return { type: 'prediction', provider: 'replicate', model: adapter.model, id: body.id, status: body.status, urls: body.urls || {}, output: body.output || null, error: body.error || null };
  } }).toProvider();
}
