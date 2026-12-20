import { getProviderCredential, ProviderAdapter } from '../../services/provider-adapter.service.js';

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';
const OPENAI_IMAGES_URL = 'https://api.openai.com/v1/images/generations';

function normalizeOpenAiError(body = {}, status = 500) {
  const providerMessage = body.error?.message || body.message || `OpenAI request failed with status ${status}`;
  return Object.assign(new Error(providerMessage), { statusCode: status >= 500 ? 503 : status, code: status === 401 || status === 403 ? 'openai_auth_failed' : 'openai_request_failed', providerMessage });
}

async function postOpenAi(url, body, signal) {
  const response = await fetch(url, { method: 'POST', signal, headers: { Authorization: `Bearer ${getProviderCredential('openai')}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw normalizeOpenAiError(data, response.status);
  return data;
}

export function createOpenAiTextProvider({ id, name, category, systemPrompt, model, priority = 60, capabilities = [] }) {
  return new ProviderAdapter({ id, provider: 'openai', name, category, model: model || process.env.OPENAI_MODEL || 'gpt-4o-mini', priority, capabilities, async execute({ operation, payload, signal, adapter }) {
    const data = await postOpenAi(OPENAI_RESPONSES_URL, { model: adapter.model, input: [{ role: 'system', content: systemPrompt }, { role: 'user', content: payload.prompt || payload.text || JSON.stringify(payload) }] }, signal);
    return { type: 'text', provider: 'openai', model: adapter.model, operation, text: data.output_text || data.output?.[0]?.content?.[0]?.text || '', raw: data };
  } }).toProvider();
}

export function createOpenAiImageProvider() {
  return new ProviderAdapter({ id: 'openai-image', provider: 'openai', name: 'OpenAI Image', category: 'image', model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1', priority: 70, capabilities: ['text-to-image', 'image-editing'], async execute({ payload, signal, adapter }) {
    const data = await postOpenAi(OPENAI_IMAGES_URL, { model: adapter.model, prompt: payload.prompt || payload.description, size: payload.size || process.env.OPENAI_IMAGE_SIZE || '1024x1024', quality: payload.quality || process.env.OPENAI_IMAGE_QUALITY || 'auto', n: Number(payload.count || 1) }, signal);
    return { type: 'image', provider: 'openai', model: adapter.model, output: data.data || [], raw: data };
  } }).toProvider();
}
