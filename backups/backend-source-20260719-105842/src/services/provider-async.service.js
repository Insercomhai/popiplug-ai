import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { validateProviderResponse } from './provider-adapter.service.js';
import { getProviderAsyncAdapter } from './provider-webhook-adapters.service.js';

export const NORMALIZED_PROVIDER_STATUSES = ['queued', 'starting', 'processing', 'succeeded', 'failed', 'cancelled', 'expired'];
const TERMINAL = new Set(['succeeded', 'failed', 'cancelled', 'expired']);
const SUCCESS = new Set(['succeeded']);
const FAILURE = new Set(['failed', 'cancelled', 'expired']);

export function providerAsyncConfig(env = process.env) {
  return {
    webhooksEnabled: String(env.PROVIDER_WEBHOOKS_ENABLED ?? 'true') === 'true',
    webhookMaxPayloadBytes: Number(env.PROVIDER_WEBHOOK_MAX_PAYLOAD_MB || 5) * 1024 * 1024,
    replayWindowSeconds: Number(env.PROVIDER_WEBHOOK_REPLAY_WINDOW_SECONDS || 300),
    pollingEnabled: String(env.PROVIDER_POLLING_ENABLED ?? 'true') === 'true',
    pollingIntervalSeconds: Number(env.PROVIDER_POLLING_INTERVAL_SECONDS || 30),
    pollingMaxAttempts: Number(env.PROVIDER_POLLING_MAX_ATTEMPTS || 120),
    jobTimeoutSeconds: Number(env.PROVIDER_JOB_TIMEOUT_SECONDS || 3600)
  };
}

export function mapProviderStatus(status = '') {
  const clean = String(status || '').toLowerCase();
  if (['queued', 'created', 'pending'].includes(clean)) return 'queued';
  if (['starting', 'started', 'initializing'].includes(clean)) return 'starting';
  if (['processing', 'running', 'in_progress', 'executing'].includes(clean)) return 'processing';
  if (['succeeded', 'success', 'completed', 'complete', 'done'].includes(clean)) return 'succeeded';
  if (['failed', 'failure', 'error', 'errored'].includes(clean)) return 'failed';
  if (['cancelled', 'canceled'].includes(clean)) return 'cancelled';
  if (['expired', 'timeout', 'timed_out'].includes(clean)) return 'expired';
  return clean || 'processing';
}

export function extractProviderJobId(result = {}) {
  return result.providerJobId || result.predictionId || result.id || result.jobId || result.requestId || null;
}

export function isAsyncProviderResult(result = {}) {
  const status = mapProviderStatus(result.status || result.state);
  const id = extractProviderJobId(result);
  return Boolean(id && !SUCCESS.has(status) && !result.url && !result.outputUrl && !Array.isArray(result.images));
}

export function webhookSecretFor(provider, env = process.env) {
  const key = `${String(provider || '').toUpperCase().replace(/[^A-Z0-9]/g, '_')}_WEBHOOK_SECRET`;
  return env[key] || env.PROVIDER_WEBHOOK_SECRET || '';
}

export function verifyWebhookSignature({ provider, payload, signature, timestamp, env = process.env }) {
  const adapter = getProviderAsyncAdapter(provider);
  if (adapter) return adapter.verifySignature({ provider, payload, signature, timestamp, env, replayWindowSeconds: providerAsyncConfig(env).replayWindowSeconds });
  const secret = webhookSecretFor(provider, env);
  if (!secret) return { ok: true, optional: true };
  const now = Math.floor(Date.now() / 1000);
  const ts = Number(timestamp || 0);
  if (!ts || Math.abs(now - ts) > providerAsyncConfig(env).replayWindowSeconds) return { ok: false, code: 'webhook_timestamp_invalid' };
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  const expected = crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
  const given = String(signature || '').replace(/^sha256=/, '');
  const ok = given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  return { ok, code: ok ? null : 'webhook_signature_invalid' };
}

export function normalizeProviderPayload(provider, payload = {}) {
  const adapter = getProviderAsyncAdapter(provider);
  if (adapter) return adapter.parseWebhook(payload);
  const result = payload.result || payload.output || payload;
  const providerJobId = payload.providerJobId || payload.predictionId || payload.id || payload.jobId || result.id || null;
  const status = mapProviderStatus(payload.status || payload.state || result.status || result.state);
  const output = result.output || result.images || result.url || result.outputUrl || payload.output || null;
  const error = payload.error || result.error || null;
  return { provider, providerJobId, status, output, error, raw: payload };
}

export async function registerProviderAsyncJob({ provider, providerJobId, jobId = null, status = 'queued', result = {}, context = {}, pollUrl = null, webhookId = null }) {
  if (!providerJobId) return null;
  const normalizedStatus = mapProviderStatus(status || result.status);
  const config = providerAsyncConfig();
  const adapter = getProviderAsyncAdapter(provider);
  const expiresAt = new Date(Date.now() + (adapter?.timeoutSeconds || config.jobTimeoutSeconds) * 1000);
  return prisma.providerAsyncJob?.upsert({
    where: { provider_providerJobId: { provider, providerJobId: String(providerJobId) } },
    update: { jobId, status: normalizedStatus, resultPayload: result, pollUrl: pollUrl || result.urls?.get || result.pollUrl || null, webhookId, expiresAt, updatedAt: new Date() },
    create: { provider, providerJobId: String(providerJobId), jobId, status: normalizedStatus, resultPayload: result, context, pollUrl: pollUrl || result.urls?.get || result.pollUrl || null, webhookId, expiresAt }
  }).catch(() => null);
}

export async function markJobWaitingForProvider(job, routerResult) {
  const result = routerResult?.result || routerResult;
  const provider = routerResult?.provider || result.provider || job.provider || 'unknown';
  const providerJobId = extractProviderJobId(result);
  const asyncJob = await registerProviderAsyncJob({ provider, providerJobId, jobId: job.id, status: result.status || 'processing', result, context: { routerTraceId: routerResult?.traceId || null, operation: routerResult?.operation || job.type } });
  await prisma.job.update({ where: { id: job.id }, data: { status: 'running', progress: Math.max(job.progress || 0, 10), provider, output: routerResult, error: null } }).catch(() => null);
  await import('./job-engine.service.js').then(({ emitJobEvent }) => emitJobEvent(job.id, 'provider.async.waiting', { provider, providerJobId, asyncJobId: asyncJob?.id || null })).catch(() => null);
  return asyncJob;
}

export async function recordWebhookEvent({ provider, eventId, payload, status = 'received' }) {
  const existing = eventId ? await prisma.providerWebhookEvent?.findFirst({ where: { providerCode: provider, providerEventId: eventId } }).catch(() => null) : null;
  if (existing) return { event: existing, duplicate: true };
  const event = await prisma.providerWebhookEvent?.create({ data: { providerCode: provider, providerEventId: eventId || null, eventType: payload.type || payload.event || payload.status || payload.task_status || payload.state || 'provider.webhook', status, payload } }).catch(() => null);
  return { event, duplicate: false };
}

export async function recordPollingAttempt({ asyncJobId, provider, providerJobId, status, attempt, response = null, error = null }) {
  return prisma.providerPollingAttempt?.create({ data: { asyncJobId, provider, providerJobId, status, attempt, response, error: error ? { code: error.code || null, message: error.message || String(error) } : null } }).catch(() => null);
}

export async function saveProviderResultPayload({ asyncJob, status, payload = {}, error = null }) {
  if (SUCCESS.has(status)) return prisma.providerResultPayload?.create({ data: { asyncJobId: asyncJob.id, provider: asyncJob.provider, providerJobId: asyncJob.providerJobId, payload } }).catch(() => null);
  if (FAILURE.has(status)) return prisma.providerResultError?.create({ data: { asyncJobId: asyncJob.id, provider: asyncJob.provider, providerJobId: asyncJob.providerJobId, code: error?.code || status, message: String(error?.message || error || status), payload } }).catch(() => null);
  return null;
}

export async function finalizeProviderResult(asyncJob, payload = {}) {
  const normalized = normalizeProviderPayload(asyncJob.provider, payload);
  const status = mapProviderStatus(normalized.status || asyncJob.status);
  await prisma.providerAsyncJob?.update({ where: { id: asyncJob.id }, data: { status, resultPayload: payload } }).catch(() => null);
  await saveProviderResultPayload({ asyncJob, status, payload, error: normalized.error });
  if (!TERMINAL.has(status)) return { status, finalized: false };
  const job = asyncJob.jobId ? await prisma.job.findUnique({ where: { id: asyncJob.jobId } }).catch(() => null) : null;
  if (!job) return { status, finalized: false, missingJob: true };
  if (SUCCESS.has(status)) {
    const result = { router: 'provider-async', provider: asyncJob.provider, model: job.model, category: job.type, operation: job.type, result: { ...payload, output: normalized.output, providerJobId: asyncJob.providerJobId, status } };
    validateProviderResponse(result.result);
    await import('./job-engine.service.js').then(({ completeJob }) => completeJob(job, result, { provider: asyncJob.provider, durationMs: job.startedAt ? Date.now() - new Date(job.startedAt).getTime() : 0 }));
    await prisma.providerAsyncJob?.update({ where: { id: asyncJob.id }, data: { completedAt: new Date() } }).catch(() => null);
    return { status, finalized: true };
  }
  await import('./job-engine.service.js').then(({ failJob }) => failJob(job, Object.assign(new Error(normalized.error?.message || `Provider job ${status}`), { code: `provider_${status}` }), { provider: asyncJob.provider, worker: 'provider_async' }));
  await prisma.providerAsyncJob?.update({ where: { id: asyncJob.id }, data: { completedAt: new Date() } }).catch(() => null);
  return { status, finalized: true };
}

export async function processProviderWebhook({ provider, payload, signature = null, timestamp = null }) {
  if (!providerAsyncConfig().webhooksEnabled) throw Object.assign(new Error('Provider webhooks are disabled.'), { statusCode: 503, code: 'provider_webhooks_disabled' });
  const verification = verifyWebhookSignature({ provider, payload, signature, timestamp });
  if (!verification.ok) throw Object.assign(new Error('Invalid provider webhook signature.'), { statusCode: 401, code: verification.code });
  const normalized = normalizeProviderPayload(provider, payload);
  const eventId = payload.id || payload.eventId || payload.webhookId || `${provider}:${normalized.providerJobId}:${normalized.status}`;
  const { event, duplicate } = await recordWebhookEvent({ provider, eventId, payload });
  if (duplicate) return { status: 'duplicate', event };
  let asyncJob = await prisma.providerAsyncJob?.findFirst({ where: { provider, providerJobId: String(normalized.providerJobId || '') } }).catch(() => null);
  if (!asyncJob && normalized.providerJobId) asyncJob = await registerProviderAsyncJob({ provider, providerJobId: normalized.providerJobId, status: normalized.status, result: payload, webhookId: event?.id || null });
  if (!asyncJob) return { status: 'accepted', event, finalized: false };
  const finalization = await finalizeProviderResult(asyncJob, payload);
  if (event?.id) await prisma.providerWebhookEvent?.update({ where: { id: event.id }, data: { status: 'processed', processedAt: new Date() } }).catch(() => null);
  return { status: 'processed', event, asyncJob, ...finalization };
}

export async function pollProviderAsyncJob(asyncJob) {
  const adapter = getProviderAsyncAdapter(asyncJob.provider);
  if (!providerAsyncConfig().pollingEnabled || adapter?.pollingEnabled === false) throw Object.assign(new Error('Provider polling is disabled.'), { statusCode: 503, code: 'provider_polling_disabled' });
  const attempt = Number(asyncJob.pollAttempts || 0) + 1;
  if (attempt > providerAsyncConfig().pollingMaxAttempts) return expireProviderAsyncJob(asyncJob, 'max_polling_attempts');
  await prisma.providerAsyncJob?.update({ where: { id: asyncJob.id }, data: { pollAttempts: attempt, lastPolledAt: new Date() } }).catch(() => null);
  if (!asyncJob.pollUrl) {
    await recordPollingAttempt({ asyncJobId: asyncJob.id, provider: asyncJob.provider, providerJobId: asyncJob.providerJobId, status: asyncJob.status, attempt, error: { code: 'poll_url_missing', message: 'Provider polling URL is missing.' } });
    return { status: asyncJob.status, polled: false };
  }
  try {
    const response = await fetch(asyncJob.pollUrl, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(Number(process.env.PROVIDER_TIMEOUT_SECONDS || 60) * 1000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(payload.message || payload.error || `Polling failed with ${response.status}`), { code: 'provider_poll_failed', statusCode: response.status });
    const normalized = adapter?.parsePolling ? adapter.parsePolling(payload) : normalizeProviderPayload(asyncJob.provider, payload);
    const normalizedPayload = { ...payload, providerJobId: normalized.providerJobId || asyncJob.providerJobId, status: normalized.status, output: normalized.output, error: normalized.error };
    await recordPollingAttempt({ asyncJobId: asyncJob.id, provider: asyncJob.provider, providerJobId: asyncJob.providerJobId, status: normalized.status, attempt, response: normalizedPayload });
    return finalizeProviderResult(asyncJob, normalizedPayload);
  } catch (error) {
    await recordPollingAttempt({ asyncJobId: asyncJob.id, provider: asyncJob.provider, providerJobId: asyncJob.providerJobId, status: 'error', attempt, error });
    throw error;
  }
}

export async function expireProviderAsyncJob(asyncJob, reason = 'provider_job_timeout') {
  const payload = { status: 'expired', error: { code: reason, message: reason }, providerJobId: asyncJob.providerJobId };
  return finalizeProviderResult(asyncJob, payload);
}

export async function expireTimedOutProviderJobs() {
  const jobs = await prisma.providerAsyncJob?.findMany({ where: { status: { in: ['queued', 'starting', 'processing'] }, expiresAt: { lt: new Date() } }, take: 50 }).catch(() => []) || [];
  const results = [];
  for (const job of jobs) results.push(await expireProviderAsyncJob(job));
  return { expired: results.length, results };
}






