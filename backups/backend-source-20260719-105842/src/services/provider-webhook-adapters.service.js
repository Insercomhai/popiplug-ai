import crypto from 'node:crypto';

const PROVIDERS = ['replicate', 'fal', 'runway', 'kling', 'pixverse', 'elevenlabs'];

function hmacSha256(secret, value) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function safeEqual(a = '', b = '') {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function signatureSecret(provider, env = process.env) {
  const key = `${String(provider || '').toUpperCase()}_WEBHOOK_SECRET`;
  return env[key] || env.PROVIDER_WEBHOOK_SECRET || '';
}

function verifyHmac({ provider, payload, signature, timestamp, env = process.env, replayWindowSeconds = 300 }) {
  const secret = signatureSecret(provider, env);
  if (!secret) return { ok: true, optional: true, provider };
  const ts = Number(timestamp || 0);
  if (!ts || Math.abs(Math.floor(Date.now() / 1000) - ts) > replayWindowSeconds) return { ok: false, code: 'webhook_timestamp_invalid', provider };
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  const value = `${ts}.${raw}`;
  const expected = hmacSha256(secret, value);
  const given = String(signature || '').replace(/^sha256=/, '').replace(/^v1,/, '').split(',')[0];
  return { ok: safeEqual(given, expected), code: safeEqual(given, expected) ? null : 'webhook_signature_invalid', provider };
}

function outputList(...values) {
  const output = [];
  const push = (value) => {
    if (!value) return;
    if (typeof value === 'string') output.push(value);
    else if (Array.isArray(value)) value.forEach(push);
    else if (typeof value === 'object') {
      if (value.url) output.push(value.url);
      if (value.outputUrl) output.push(value.outputUrl);
      if (value.video_url) output.push(value.video_url);
      if (value.audio_url) output.push(value.audio_url);
      if (value.image_url) output.push(value.image_url);
      if (value.uri) output.push(value.uri);
      if (value.videos) push(value.videos);
      if (value.audios) push(value.audios);
      if (value.images) push(value.images);
      if (value.output) push(value.output);
    }
  };
  values.forEach(push);
  return [...new Set(output)];
}

function normalizeStatus(provider, status) {
  const clean = String(status ?? '').toLowerCase();
  const maps = {
    replicate: { starting: 'starting', processing: 'processing', succeeded: 'succeeded', failed: 'failed', canceled: 'cancelled', cancelled: 'cancelled' },
    fal: { in_queue: 'queued', queued: 'queued', in_progress: 'processing', running: 'processing', completed: 'succeeded', succeeded: 'succeeded', failed: 'failed', cancelled: 'cancelled' },
    runway: { pending: 'queued', queued: 'queued', running: 'processing', processing: 'processing', succeeded: 'succeeded', success: 'succeeded', failed: 'failed', cancelled: 'cancelled', canceled: 'cancelled', expired: 'expired' },
    kling: { submitted: 'queued', queued: 'queued', processing: 'processing', succeed: 'succeeded', succeeded: 'succeeded', failed: 'failed', failure: 'failed' },
    pixverse: { '0': 'queued', '1': 'processing', '5': 'succeeded', '6': 'failed', '7': 'failed', queued: 'queued', processing: 'processing', success: 'succeeded', succeeded: 'succeeded', failed: 'failed' },
    elevenlabs: { queued: 'queued', processing: 'processing', generating: 'processing', done: 'succeeded', completed: 'succeeded', succeeded: 'succeeded', failed: 'failed', error: 'failed' }
  };
  return maps[provider]?.[clean] || clean || 'processing';
}

function providerJobId(provider, payload = {}) {
  if (provider === 'replicate') return payload.providerJobId || payload.predictionId || payload.id || payload.jobId;
  if (provider === 'fal') return payload.providerJobId || payload.request_id || payload.requestId || payload.jobId || payload.id;
  if (provider === 'runway') return payload.providerJobId || payload.jobId || payload.id || payload.task_id || payload.taskId;
  if (provider === 'kling') return payload.providerJobId || payload.jobId || payload.task_id || payload.taskId || payload.id;
  if (provider === 'pixverse') return payload.providerJobId || payload.jobId || payload.task_id || payload.taskId || payload.data?.task_id || payload.data?.id || payload.id;
  if (provider === 'elevenlabs') return payload.providerJobId || payload.jobId || payload.history_item_id || payload.generation_id || payload.request_id || payload.id;
  return payload.id || payload.jobId || payload.providerJobId;
}

function errorFrom(provider, payload = {}) {
  const candidate = payload.error || payload.failure || payload.message || payload.data?.error || payload.task_result?.error;
  if (!candidate) return null;
  if (typeof candidate === 'string') return { code: `${provider}_error`, message: candidate };
  return { code: candidate.code || `${provider}_error`, message: candidate.message || candidate.detail || JSON.stringify(candidate) };
}

function parseReplicate(payload = {}) {
  return { provider: 'replicate', providerJobId: providerJobId('replicate', payload), status: normalizeStatus('replicate', payload.status), output: outputList(payload.output, payload.urls?.stream), error: errorFrom('replicate', payload), pollUrl: payload.urls?.get || null, eventId: payload.id ? `replicate:${payload.id}:${payload.status}` : null, raw: payload };
}

function parseFal(payload = {}) {
  const data = payload.payload || payload.data || payload;
  return { provider: 'fal', providerJobId: providerJobId('fal', data), status: normalizeStatus('fal', data.status || payload.status), output: outputList(data.output, data.images, data.video, data.audio, data.url), error: errorFrom('fal', data), pollUrl: data.status_url || data.statusUrl || data.urls?.status || null, eventId: payload.event_id || payload.eventId || (providerJobId('fal', data) ? `fal:${providerJobId('fal', data)}:${data.status}` : null), raw: payload };
}

function parseRunway(payload = {}) {
  return { provider: 'runway', providerJobId: providerJobId('runway', payload), status: normalizeStatus('runway', payload.status || payload.state), output: outputList(payload.output, payload.result, payload.artifacts), error: errorFrom('runway', payload), pollUrl: payload.pollUrl || payload.urls?.get || null, eventId: payload.event_id || (providerJobId('runway', payload) ? `runway:${providerJobId('runway', payload)}:${payload.status || payload.state}` : null), raw: payload };
}

function parseKling(payload = {}) {
  const result = payload.task_result || payload.taskResult || payload.result || payload;
  return { provider: 'kling', providerJobId: providerJobId('kling', payload), status: normalizeStatus('kling', payload.task_status || payload.taskStatus || payload.status), output: outputList(result.videos, result.video, result.url), error: errorFrom('kling', payload), pollUrl: payload.pollUrl || payload.urls?.get || null, eventId: payload.event_id || (providerJobId('kling', payload) ? `kling:${providerJobId('kling', payload)}:${payload.task_status || payload.status}` : null), raw: payload };
}

function parsePixVerse(payload = {}) {
  const data = payload.data || payload;
  return { provider: 'pixverse', providerJobId: providerJobId('pixverse', payload), status: normalizeStatus('pixverse', data.status ?? payload.status), output: outputList(data.video_url, data.output, data.url, data.videos), error: errorFrom('pixverse', payload), pollUrl: data.pollUrl || payload.pollUrl || payload.urls?.get || null, eventId: payload.event_id || (providerJobId('pixverse', payload) ? `pixverse:${providerJobId('pixverse', payload)}:${data.status ?? payload.status}` : null), raw: payload };
}

function parseElevenLabs(payload = {}) {
  return { provider: 'elevenlabs', providerJobId: providerJobId('elevenlabs', payload), status: normalizeStatus('elevenlabs', payload.status || payload.state), output: outputList(payload.audio_url, payload.output, payload.result, payload.history_item?.audio_url), error: errorFrom('elevenlabs', payload), pollUrl: payload.pollUrl || payload.urls?.get || null, eventId: payload.event_id || (providerJobId('elevenlabs', payload) ? `elevenlabs:${providerJobId('elevenlabs', payload)}:${payload.status || payload.state}` : null), raw: payload };
}

const parsers = { replicate: parseReplicate, fal: parseFal, runway: parseRunway, kling: parseKling, pixverse: parsePixVerse, elevenlabs: parseElevenLabs };

export function getProviderAsyncAdapter(provider) {
  const id = String(provider || '').toLowerCase().replace(/-.*$/, '');
  const parser = parsers[id];
  if (!parser) return null;
  return {
    provider: id,
    verifySignature: (args) => verifyHmac({ ...args, provider: id }),
    parseWebhook: parser,
    parsePolling: parser,
    mapStatus: (status) => normalizeStatus(id, status),
    extractOutput: (payload) => parser(payload).output,
    extractError: (payload) => parser(payload).error,
    retryable: (payload) => !['failed', 'cancelled', 'expired'].includes(parser(payload).status),
    timeoutSeconds: Number(process.env[`${id.toUpperCase()}_TIMEOUT_SECONDS`] || process.env.PROVIDER_JOB_TIMEOUT_SECONDS || 3600),
    pollingEnabled: String(process.env[`${id.toUpperCase()}_POLLING_ENABLED`] ?? process.env.PROVIDER_POLLING_ENABLED ?? 'true') === 'true'
  };
}

export const ReplicateWebhookAdapter = { parse: parseReplicate, verifySignature: (args) => verifyHmac({ ...args, provider: 'replicate' }) };
export const FalWebhookAdapter = { parse: parseFal, verifySignature: (args) => verifyHmac({ ...args, provider: 'fal' }) };
export const RunwayWebhookAdapter = { parse: parseRunway, verifySignature: (args) => verifyHmac({ ...args, provider: 'runway' }) };
export const KlingWebhookAdapter = { parse: parseKling, verifySignature: (args) => verifyHmac({ ...args, provider: 'kling' }) };
export const PixVerseWebhookAdapter = { parse: parsePixVerse, verifySignature: (args) => verifyHmac({ ...args, provider: 'pixverse' }) };
export const ElevenLabsWebhookAdapter = { parse: parseElevenLabs, verifySignature: (args) => verifyHmac({ ...args, provider: 'elevenlabs' }) };
export const ReplicatePollingAdapter = { parse: parseReplicate };
export const FalPollingAdapter = { parse: parseFal };
export const RunwayPollingAdapter = { parse: parseRunway };
export const KlingPollingAdapter = { parse: parseKling };
export const PixVersePollingAdapter = { parse: parsePixVerse };
export const ElevenLabsPollingAdapter = { parse: parseElevenLabs };
export const providerSpecificAsyncProviders = PROVIDERS;

