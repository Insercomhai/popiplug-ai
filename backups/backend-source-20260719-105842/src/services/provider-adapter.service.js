import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';

const PRIVATE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);
const SECRET_PATTERNS = [/api[_-]?key/i, /token/i, /secret/i, /authorization/i, /password/i];

export const PROVIDER_ENV_KEYS = {
  openai: 'OPENAI_API_KEY',
  replicate: 'REPLICATE_API_TOKEN',
  stability: 'STABILITY_API_KEY',
  fal: 'FAL_API_KEY',
  google: 'GOOGLE_AI_API_KEY',
  runway: 'RUNWAY_API_KEY',
  kling: 'KLING_API_KEY',
  pixverse: 'PIXVERSE_API_KEY',
  elevenlabs: 'ELEVENLABS_API_KEY',
  custom: 'CUSTOM_AI_PROVIDER_KEY',
  comfyui: 'COMFYUI_BASE_URL'
};

export function providerRuntimeConfig(env = process.env) {
  return {
    timeoutMs: Number(env.PROVIDER_TIMEOUT_SECONDS || env.AI_PROVIDER_TIMEOUT_MS || 120) * 1000,
    maxRetries: Math.max(0, Number(env.PROVIDER_MAX_RETRIES || 1)),
    fallbackEnabled: String(env.PROVIDER_FALLBACK_ENABLED ?? 'true') === 'true',
    usageTrackingEnabled: String(env.PROVIDER_USAGE_TRACKING_ENABLED ?? 'true') === 'true',
    costTrackingEnabled: String(env.PROVIDER_COST_TRACKING_ENABLED ?? 'true') === 'true'
  };
}

export function maskSecret(value = '') {
  const text = String(value || '');
  if (!text) return '';
  if (text.length <= 8) return '***';
  return `${text.slice(0, 4)}...${text.slice(-4)}`;
}

export function maskSecrets(value) {
  if (Array.isArray(value)) return value.map(maskSecrets);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, SECRET_PATTERNS.some((pattern) => pattern.test(key)) ? maskSecret(item) : maskSecrets(item)]));
  }
  return value;
}

export function hasCredential(provider, env = process.env) {
  const key = PROVIDER_ENV_KEYS[provider];
  const value = key ? env[key] : null;
  return Boolean(value && !String(value).startsWith('replace-with') && !String(value).startsWith('coloque_'));
}

export function getProviderCredential(provider, env = process.env) {
  const key = PROVIDER_ENV_KEYS[provider];
  const value = key ? env[key] : null;
  if (!value || String(value).startsWith('replace-with')) throw Object.assign(new Error(`${key || provider} is missing.`), { statusCode: 503, code: 'provider_credentials_missing', provider });
  return value;
}

export function validateOutputUrl(url) {
  if (!url) return null;
  let parsed;
  try { parsed = new URL(String(url)); } catch { throw Object.assign(new Error('Provider output URL is invalid.'), { statusCode: 400, code: 'provider_output_url_invalid' }); }
  if (!['https:', 'http:'].includes(parsed.protocol)) throw Object.assign(new Error('Provider output URL protocol is not allowed.'), { statusCode: 400, code: 'provider_output_url_invalid' });
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOSTS.has(host) || host.endsWith('.local') || host.startsWith('10.') || host.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
    throw Object.assign(new Error('Provider output URL points to a private host.'), { statusCode: 400, code: 'provider_output_url_private' });
  }
  return parsed.toString();
}

export function validateProviderResponse(result = {}) {
  const urls = [];
  if (result.url) urls.push(result.url);
  if (result.outputUrl) urls.push(result.outputUrl);
  if (Array.isArray(result.output)) urls.push(...result.output.filter((item) => typeof item === 'string'));
  if (Array.isArray(result.output)) urls.push(...result.output.map((item) => item?.url).filter(Boolean));
  for (const url of urls) validateOutputUrl(url);
  return true;
}

async function findProviderRecord(providerId) {
  return prisma.aiProvider?.findFirst({ where: { OR: [{ code: providerId }, { name: providerId }] } }).catch(() => null);
}

export async function logProviderRequest({ providerId, category, operation, model = null, request = {}, context = {} }) {
  const provider = await findProviderRecord(providerId);
  return prisma.providerRequest?.create({ data: { providerId: provider?.id || null, providerCode: providerId, category, operation, model, status: 'started', traceId: context.traceId || context.requestId || null, jobId: context.jobId || null, userId: context.userId || null, request: maskSecrets(request) } }).catch(() => null);
}

export async function logProviderResponse({ requestId = null, providerId, status = 'success', response = {}, latencyMs = 0, costCents = 0, tokensInput = 0, tokensOutput = 0 }) {
  if (requestId) await prisma.providerRequest?.update({ where: { id: requestId }, data: { status, latencyMs, completedAt: new Date() } }).catch(() => null);
  await prisma.providerResponse?.create({ data: { requestId, providerCode: providerId, status, response: maskSecrets(response), latencyMs, costCents, tokensInput, tokensOutput } }).catch(() => null);
  await trackProviderUsage({ providerId, status, costCents, requests: 1, tokensInput, tokensOutput }).catch(() => null);
}

export async function logProviderError({ requestId = null, providerId, error, retryable = true, latencyMs = 0 }) {
  const message = String(error?.providerMessage || error?.message || error || 'Provider error').slice(0, 1000);
  if (requestId) await prisma.providerRequest?.update({ where: { id: requestId }, data: { status: 'error', latencyMs, completedAt: new Date() } }).catch(() => null);
  await prisma.providerError?.create({ data: { requestId, providerCode: providerId, code: error?.code || 'provider_error', message, retryable, metadata: maskSecrets({ statusCode: error?.statusCode, providerMessage: error?.providerMessage }) } }).catch(() => null);
}

export async function trackProviderUsage({ providerId, status = 'success', requests = 1, costCents = 0, tokensInput = 0, tokensOutput = 0 }) {
  if (!providerRuntimeConfig().usageTrackingEnabled) return null;
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  return prisma.providerUsageDaily?.upsert({
    where: { providerCode_day: { providerCode: providerId, day } },
    update: { requests: { increment: requests }, successes: { increment: status === 'success' ? requests : 0 }, failures: { increment: status === 'success' ? 0 : requests }, costCents: { increment: costCents }, tokensInput: { increment: tokensInput }, tokensOutput: { increment: tokensOutput } },
    create: { providerCode: providerId, day, requests, successes: status === 'success' ? requests : 0, failures: status === 'success' ? 0 : requests, costCents, tokensInput, tokensOutput }
  }).catch(() => null);
}

export class ProviderAdapter {
  constructor({ id, provider, name, category, model = null, endpoint = null, envKey = null, priority = 50, capabilities = [], execute = null }) {
    this.id = id;
    this.provider = provider || id;
    this.name = name || id;
    this.category = category;
    this.model = model;
    this.endpoint = endpoint;
    this.envKey = envKey;
    this.priority = priority;
    this.capabilities = capabilities;
    this.executeImpl = execute;
  }

  isEnabled(env = process.env) {
    if (this.provider === 'comfyui') return Boolean(env.COMFYUI_BASE_URL);
    if (this.provider === 'custom') return Boolean(env.CUSTOM_AI_PROVIDER_URL);
    return hasCredential(this.provider, env);
  }

  toProvider() {
    return { id: this.id, name: this.name, category: this.category, priority: this.priority, enabled: this.isEnabled(), capabilities: this.capabilities, execute: (args) => this.execute(args) };
  }

  async execute({ operation, payload = {}, signal = null, context = {} }) {
    const startedAt = Date.now();
    const request = await logProviderRequest({ providerId: this.id, category: this.category, operation, model: this.model || payload.model || null, request: payload, context });
    try {
      const result = this.executeImpl ? await this.executeImpl({ operation, payload, signal, context, adapter: this }) : await this.executeHttp({ operation, payload, signal });
      validateProviderResponse(result);
      await logProviderResponse({ requestId: request?.id || null, providerId: this.id, status: 'success', response: result, latencyMs: Date.now() - startedAt, costCents: result.costCents || 0, tokensInput: result.tokensInput || 0, tokensOutput: result.tokensOutput || 0 });
      return result;
    } catch (error) {
      await logProviderError({ requestId: request?.id || null, providerId: this.id, error, retryable: error.statusCode >= 500 || error.code === 'provider_timeout', latencyMs: Date.now() - startedAt });
      throw error;
    }
  }

  async executeHttp({ operation, payload = {}, signal = null }) {
    const url = this.endpoint || process.env.CUSTOM_AI_PROVIDER_URL;
    if (!url) throw Object.assign(new Error('Provider endpoint is not configured.'), { statusCode: 503, code: 'provider_endpoint_missing' });
    const headers = { 'Content-Type': 'application/json' };
    if (this.provider !== 'comfyui') headers.Authorization = `Bearer ${getProviderCredential(this.provider)}`;
    const response = await fetch(url, { method: 'POST', signal, headers, body: JSON.stringify({ operation, model: this.model, input: payload }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.message || data.error || `Provider failed with ${response.status}`), { statusCode: response.status, code: 'provider_http_failed' });
    return { type: this.category, provider: this.provider, model: this.model, operation, ...data };
  }
}

export const ProviderCredentialVault = { getProviderCredential, hasCredential, maskSecret, maskSecrets };
export const ProviderUsageTracker = { trackProviderUsage };
export const ProviderCostTracker = { trackProviderUsage };
export function providerTraceId() { return `provider_${crypto.randomBytes(12).toString('hex')}`; }

