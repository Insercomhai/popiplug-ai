import { getProviderCredential, ProviderAdapter } from '../../services/provider-adapter.service.js';

function jsonHeaders(provider) {
  const headers = { 'Content-Type': 'application/json' };
  if (provider === 'google') headers['x-goog-api-key'] = getProviderCredential('google');
  else if (provider !== 'comfyui') headers.Authorization = `Bearer ${getProviderCredential(provider)}`;
  return headers;
}

async function postJson({ provider, url, body, signal }) {
  const response = await fetch(url, { method: 'POST', signal, headers: jsonHeaders(provider), body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.message || data.error || `${provider} request failed with status ${response.status}`), { statusCode: response.status, code: `${provider}_request_failed`, providerMessage: data.message || data.error });
  return data;
}

export function createHttpAiProvider({ id, provider, name, category, endpoint, model = null, priority = 80, capabilities = [], bodyBuilder = null }) {
  return new ProviderAdapter({ id, provider, name, category, endpoint, model, priority, capabilities, async execute({ operation, payload, signal, adapter }) {
    const body = bodyBuilder ? bodyBuilder({ operation, payload, model: adapter.model }) : { operation, model: adapter.model, input: payload };
    const data = await postJson({ provider, url: endpoint, body, signal });
    return { type: category, provider, model: adapter.model, operation, ...data };
  } }).toProvider();
}

export function createStabilityProvider() {
  return createHttpAiProvider({ id: 'stability-image', provider: 'stability', name: 'Stability AI', category: 'image', endpoint: process.env.STABILITY_API_URL || 'https://api.stability.ai/v2beta/stable-image/generate/core', model: process.env.STABILITY_MODEL || 'stable-image-core', priority: Number(process.env.STABILITY_PRIORITY || 60), capabilities: ['text-to-image', 'image-to-image', 'upscale'] });
}

export function createFalProvider({ category = 'image', id = 'fal-image', model = process.env.FAL_IMAGE_MODEL || 'fal-ai/flux/dev' } = {}) {
  return createHttpAiProvider({ id, provider: 'fal', name: 'Fal AI', category, endpoint: process.env.FAL_API_URL || `https://queue.fal.run/${model}`, model, priority: Number(process.env.FAL_PRIORITY || 55), capabilities: category === 'video' ? ['text-to-video', 'image-to-video'] : ['text-to-image', 'image-to-image'] });
}

export function createGoogleAiProvider() {
  return createHttpAiProvider({ id: 'google-ai', provider: 'google', name: 'Google AI', category: 'chat', endpoint: process.env.GOOGLE_AI_API_URL || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', model: process.env.GOOGLE_AI_MODEL || 'gemini-1.5-flash', priority: Number(process.env.GOOGLE_AI_PRIORITY || 75), capabilities: ['chat', 'llm'] });
}

export function createVideoProviderAdapter({ id, provider, name, envUrl, modelEnv, keyProvider = provider, priority = 70 }) {
  return createHttpAiProvider({ id, provider: keyProvider, name, category: 'video', endpoint: process.env[envUrl] || process.env.CUSTOM_AI_PROVIDER_URL || '', model: process.env[modelEnv] || id, priority, capabilities: ['text-to-video', 'image-to-video'] });
}

export function createVoiceProviderAdapter() {
  return createHttpAiProvider({ id: 'elevenlabs-voice', provider: 'elevenlabs', name: 'ElevenLabs Voice', category: 'voice', endpoint: process.env.ELEVENLABS_API_URL || 'https://api.elevenlabs.io/v1/text-to-speech', model: process.env.ELEVENLABS_VOICE_ID || 'default', priority: Number(process.env.ELEVENLABS_PRIORITY || 40), capabilities: ['text-to-speech', 'voice-clone'] });
}

export function createMusicProviderAdapter() {
  return createHttpAiProvider({ id: 'music-http', provider: 'custom', name: 'Suno/Udio-ready Music Adapter', category: 'music', endpoint: process.env.MUSIC_PROVIDER_URL || process.env.CUSTOM_AI_PROVIDER_URL || '', model: process.env.MUSIC_PROVIDER_MODEL || 'music-generation', priority: Number(process.env.MUSIC_PROVIDER_PRIORITY || 90), capabilities: ['music-generator', 'sound-effects'] });
}

export function createCustomHttpProvider() {
  return createHttpAiProvider({ id: 'custom-http-ai', provider: 'custom', name: 'Custom HTTP AI Provider', category: process.env.CUSTOM_AI_PROVIDER_CATEGORY || 'image', endpoint: process.env.CUSTOM_AI_PROVIDER_URL || '', model: process.env.CUSTOM_AI_PROVIDER_MODEL || 'custom', priority: Number(process.env.CUSTOM_AI_PROVIDER_PRIORITY || 95), capabilities: ['generate', 'text-to-image', 'text-to-video', 'text-to-speech', 'chat'] });
}

export function createComfyUiProvider() {
  return createHttpAiProvider({ id: 'local-comfyui', provider: 'comfyui', name: 'Local ComfyUI', category: 'image', endpoint: process.env.COMFYUI_BASE_URL ? `${process.env.COMFYUI_BASE_URL.replace(/\/$/, '')}/prompt` : '', model: 'comfyui-workflow', priority: Number(process.env.COMFYUI_PRIORITY || 85), capabilities: ['text-to-image', 'image-to-image', 'workflow'] });
}

export const VideoProviderAdapter = { createVideoProviderAdapter };
export const VoiceProviderAdapter = { createVoiceProviderAdapter };
export const MusicProviderAdapter = { createMusicProviderAdapter };
export const CustomHttpProvider = { createCustomHttpProvider };
export const ComfyUIProvider = { createComfyUiProvider };
