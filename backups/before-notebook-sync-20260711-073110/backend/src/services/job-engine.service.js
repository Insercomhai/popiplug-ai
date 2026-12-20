import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { executeAiRouter } from './ai-router.service.js';
import { confirmReservedCredits, getToolCreditCost, refundReservedCredits, reserveCredits } from './credits.service.js';
import { enqueueCancellation, enqueueDeadLetter, enqueueJob, enqueueRetry, getQueueStats, normalizePriority } from './queue.service.js';
import { queueWebhookEvents } from './developer.service.js';
import { createMediaFileRecord } from './storage.service.js';
import { emitJobNotification } from './notification.service.js';
import { isAsyncProviderResult, markJobWaitingForProvider } from './provider-async.service.js';

export const JOB_STATES = ['queued', 'waiting', 'scheduled', 'running', 'completed', 'failed', 'cancelled', 'expired', 'refunded'];
export const JOB_EVENTS = ['job.created', 'job.queued', 'job.started', 'job.progress', 'job.completed', 'job.failed', 'job.retry', 'job.cancelled', 'job.refunded', 'job.deleted'];
export const JOB_PRIORITIES = ['critical', 'high', 'normal', 'low', 'background'];

export function computeBackoffMs(attempt, baseMs = 5000) {
  return Math.min(Number(process.env.JOB_MAX_BACKOFF_MS || 15 * 60 * 1000), baseMs * 2 ** Math.max(0, attempt - 1));
}

export function inferCategory(type = '') {
  const value = String(type).toLowerCase();
  if (value.includes('video')) return 'video';
  if (value.includes('voice') || value.includes('speech') || value.includes('dub')) return 'voice';
  if (value.includes('music') || value.includes('sound')) return 'music';
  if (value.includes('avatar')) return 'avatar';
  if (value.includes('chat')) return 'chat';
  if (value.includes('agent')) return 'agent';
  return 'image';
}

export async function emitJobEvent(jobId, type, payload = {}) {
  if (String(process.env.ENABLE_JOB_EVENTS || 'true') !== 'true') return null;
  const event = await prisma.jobEvent?.create({ data: { jobId, type, payload } }).catch(() => null);
  await prisma.jobLog?.create({ data: { jobId, level: type.includes('failed') ? 'error' : 'info', message: type, metadata: payload } }).catch(() => null);
  return event;
}

export async function logJob(jobId, level, message, metadata = {}) {
  return prisma.jobLog?.create({ data: { jobId, level, message, metadata } }).catch(() => null);
}

function includeJobDetails() {
  return { events: { orderBy: { createdAt: 'desc' }, take: 50 }, logs: { orderBy: { createdAt: 'desc' }, take: 100 }, outputs: true, inputs: true, failures: true, retries: true };
}

export async function createJob({ user = null, body = {}, source = 'api' }) {
  const type = body.type || body.tool || 'text-to-image';
  const priority = normalizePriority(body.priority, user);
  const idempotencyKey = body.idempotencyKey || body.idempotency_key || null;
  if (idempotencyKey && user?.id) {
    const existing = await prisma.job.findFirst({ where: { userId: user.id, idempotencyKey, status: { notIn: ['failed', 'cancelled', 'expired'] } } }).catch(() => null);
    if (existing) return { job: existing, duplicate: true, queue: { status: 'duplicate' } };
  }

  const cost = Math.max(0, Number(body.cost || getToolCreditCost(type, body.options || body.input || {})));
  const status = body.scheduledAt ? 'scheduled' : 'queued';
  const traceId = body.traceId || `trace_${crypto.randomBytes(12).toString('hex')}`;
  const job = await prisma.job.create({
    data: {
      type,
      status,
      prompt: body.prompt || null,
      input: body.input || body.parameters || body || {},
      priority,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      maxRetries: Number(body.maxRetries || process.env.MAX_JOB_RETRIES || 3),
      queueName: process.env.REDIS_QUEUE_NAME || process.env.JOBS_QUEUE || 'popiplug:jobs',
      provider: body.provider || null,
      model: body.model || null,
      seed: body.seed ? String(body.seed) : null,
      resolution: body.resolution || null,
      aspectRatio: body.aspectRatio || body.aspect_ratio || null,
      cost,
      idempotencyKey,
      traceId,
      userId: user?.id || body.userId || null,
      assetId: body.assetId || null
    }
  });

  await prisma.jobInput?.create({ data: { jobId: job.id, kind: 'json', data: body.input || body.parameters || body || {}, metadata: { source } } }).catch(() => null);
  await emitJobEvent(job.id, 'job.created', { source, priority, cost });
  let credits = null;
  if (job.userId && cost > 0) {
    credits = await reserveCredits({ userId: job.userId, tool: type, amount: cost, reason: 'job_engine_reserved', jobId: job.id, metadata: { source } });
  }
  const queue = await enqueueJob(job, { priority, scheduledAt: job.scheduledAt });
  await emitJobEvent(job.id, job.scheduledAt ? 'job.queued' : 'job.queued', queue);
  if (job.userId) await queueWebhookEvents(job.userId, 'job.created', { id: job.id, status: job.status, type: job.type }).catch(() => null);
  return { job, queue, credits, duplicate: false };
}

export async function listJobs({ user = null, query = {}, admin = false }) {
  const where = {};
  if (!admin) where.userId = user?.id || '__none__';
  if (query.status) where.status = String(query.status);
  if (query.type) where.type = String(query.type);
  return prisma.job.findMany({ where, orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }], take: Math.min(Number(query.limit || 100), 200) });
}

export async function getJob(jobId, { user = null, admin = false } = {}) {
  const where = admin ? { id: jobId } : { id: jobId, userId: user?.id || '__none__' };
  const job = await prisma.job.findFirst({ where, include: includeJobDetails() });
  if (!job) throw Object.assign(new Error('Job not found.'), { statusCode: 404 });
  return job;
}

export async function updateJobProgress(jobId, progress, payload = {}) {
  const value = Math.max(0, Math.min(100, Number(progress || 0)));
  const job = await prisma.job.update({ where: { id: jobId }, data: { progress: value } });
  await emitJobEvent(jobId, 'job.progress', { progress: value, ...payload });
  return job;
}

export async function cancelJob(jobId, { user = null, admin = false, reason = 'cancelled_by_user' } = {}) {
  const job = await getJob(jobId, { user, admin });
  if (['completed', 'failed', 'cancelled', 'expired', 'refunded'].includes(job.status)) return job;
  const updated = await prisma.job.update({ where: { id: job.id }, data: { status: 'cancelled', lockedBy: null } });
  await enqueueCancellation(job.id);
  await emitJobEvent(job.id, 'job.cancelled', { reason });
  await emitJobNotification(updated, 'job.cancelled', { reason });
  if (job.userId && Number(job.cost || 0) > 0) {
    await refundReservedCredits({ userId: job.userId, amount: job.cost, tool: job.type, reason: 'job_cancelled_refund', jobId: job.id }).catch(() => null);
    await emitJobEvent(job.id, 'job.refunded', { amount: job.cost });
    await emitJobNotification(updated, 'job.refunded', { amount: job.cost });
  }
  if (job.userId) await queueWebhookEvents(job.userId, 'job.failed', { id: job.id, status: 'cancelled', reason }).catch(() => null);
  return updated;
}

export async function retryJob(jobId, { user = null, admin = false, reason = 'manual_retry' } = {}) {
  const job = await getJob(jobId, { user, admin });
  if (job.attempts >= job.maxRetries) throw Object.assign(new Error('Max retries exceeded.'), { statusCode: 400 });
  const attempt = job.attempts + 1;
  const delayMs = computeBackoffMs(attempt);
  const scheduledAt = new Date(Date.now() + delayMs);
  const updated = await prisma.job.update({ where: { id: job.id }, data: { status: 'waiting', attempts: attempt, scheduledAt, error: null } });
  await prisma.jobRetry?.create({ data: { jobId: job.id, attempt, reason, scheduledAt } }).catch(() => null);
  const queue = await enqueueRetry(updated, attempt, delayMs);
  await emitJobEvent(job.id, 'job.retry', { attempt, delayMs, reason });
  return { job: updated, queue };
}

export async function completeJob(job, result, { provider = null, durationMs = 0 } = {}) {
  const updated = await prisma.job.update({ where: { id: job.id }, data: { status: 'completed', progress: 100, output: result, provider: provider || job.provider, completedAt: new Date(), creditsConsumed: job.cost || 0 } });
  await prisma.jobOutput?.create({ data: { jobId: job.id, kind: 'json', data: result, metadata: { durationMs, provider } } }).catch(() => null);
  const outputUrl = result?.result?.url || result?.result?.outputUrl || result?.url || null;
  if (job.userId && outputUrl && inferCategory(job.type) !== 'image') {
    const media = await createMediaFileRecord({ userId: job.userId, originalName: job.id + '-output', storageKey: 'jobs/' + job.id + '/output', url: outputUrl, mimeType: result?.result?.mimeType || 'application/octet-stream', kind: 'generated', visibility: 'private', metadata: { jobId: job.id, provider, source: 'job_output_media' } }).catch(() => null);
    if (media) await prisma.mediaUsage?.create({ data: { fileId: media.id, ownerId: job.userId, usageType: 'job_output', targetType: 'job', targetId: job.id } }).catch(() => null);
  }
  if (job.userId && Number(job.cost || 0) > 0) await confirmReservedCredits({ userId: job.userId, amount: job.cost, tool: job.type, reason: 'job_engine_charged', jobId: job.id }).catch(() => null);
  if (inferCategory(job.type) === 'image') await import('./image-worker.service.js').then(async ({ processCompletedImageJob, processFailedImageJob }) => { try { await processCompletedImageJob(updated, result); } catch (finalizeError) { await processFailedImageJob(updated, finalizeError).catch(() => null); } });
  await emitJobEvent(job.id, 'job.completed', { durationMs, provider });
  await emitJobNotification(updated, 'job.completed', { durationMs, provider });
  if (job.userId) await queueWebhookEvents(job.userId, 'job.completed', { id: job.id, status: 'completed', type: job.type }).catch(() => null);
  return updated;
}

export async function failJob(job, error, { provider = null, worker = null } = {}) {
  const message = String(error.message || error || 'Job failed').slice(0, 1000);
  await prisma.jobFailure?.create({ data: { jobId: job.id, code: error.code || null, message, stack: error.stack || null, provider, metadata: { worker } } }).catch(() => null);
  await emitJobEvent(job.id, 'job.failed', { code: error.code || 'job_failed', message, provider });
  if (job.attempts < job.maxRetries) return retryJob(job.id, { admin: true, reason: error.code || 'worker_failure' });
  const updated = await prisma.job.update({ where: { id: job.id }, data: { status: 'failed', error: message, lockedBy: null } });
  await emitJobNotification(updated, 'job.failed', { code: error.code || 'job_failed', message, provider });
  await enqueueDeadLetter(job, message);
  if (job.userId && Number(job.cost || 0) > 0) {
    await refundReservedCredits({ userId: job.userId, amount: job.cost, tool: job.type, reason: 'job_failed_refund', jobId: job.id }).catch(() => null);
    await emitJobEvent(job.id, 'job.refunded', { amount: job.cost });
    await emitJobNotification(updated, 'job.refunded', { amount: job.cost });
  }
  if (inferCategory(job.type) === 'image') await import('./image-worker.service.js').then(({ processFailedImageJob }) => processFailedImageJob(updated, error).catch(() => null));
  if (job.userId) await queueWebhookEvents(job.userId, 'job.failed', { id: job.id, status: 'failed', type: job.type, error: error.code || 'job_failed' }).catch(() => null);
  return updated;
}

export async function processJob(jobId, { workerName = 'local-worker', workerKind = 'generic' } = {}) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || ['cancelled', 'completed', 'expired'].includes(job.status)) return job;
  const startedAt = Date.now();
  const running = await prisma.job.update({ where: { id: job.id }, data: { status: 'running', startedAt: new Date(), lockedBy: workerName, attempts: { increment: 1 } } });
  await registerWorkerHeartbeat({ name: workerName, kind: workerKind, activeJobs: 1 });
  await emitJobEvent(job.id, 'job.started', { workerName, workerKind });
  await emitJobNotification(running, 'job.started', { workerName, workerKind });
  try {
    const category = inferCategory(job.type);
    const result = await executeAiRouter(category, job.type, job.input || {}, { userId: job.userId, jobId: job.id, traceId: job.traceId, source: 'job_engine', preferredProvider: job.provider, preferredModel: job.model });
    await prisma.providerMetric?.create({ data: { provider: result.provider || job.provider || 'unknown', category, status: 'ok', latencyMs: Date.now() - startedAt, successes: 1 } }).catch(() => null);
    if (isAsyncProviderResult(result?.result || result)) {
      await markJobWaitingForProvider(running, result);
      await emitJobEvent(job.id, 'provider.async.registered', { provider: result.provider, status: result.result?.status || result.status || 'processing' });
      return prisma.job.findUnique({ where: { id: job.id } });
    }
    return completeJob(running, result, { provider: result.provider, durationMs: Date.now() - startedAt });
  } catch (error) {
    await prisma.providerMetric?.create({ data: { provider: job.provider || 'unknown', category: inferCategory(job.type), status: 'error', latencyMs: Date.now() - startedAt, failures: 1, metadata: { code: error.code || null } } }).catch(() => null);
    return failJob(running, error, { provider: job.provider, worker: workerName });
  } finally {
    await registerWorkerHeartbeat({ name: workerName, kind: workerKind, activeJobs: 0 });
  }
}

export async function registerWorkerHeartbeat({ name, kind = 'generic', activeJobs = 0, cpuUsage = 0, memoryUsage = 0, gpuUsage = 0, metadata = {} }) {
  return prisma.workerNode?.upsert({
    where: { name },
    update: { kind, status: 'online', activeJobs, cpuUsage, memoryUsage, gpuUsage, metadata, heartbeatAt: new Date() },
    create: { name, kind, status: 'online', activeJobs, cpuUsage, memoryUsage, gpuUsage, metadata }
  }).catch(() => null);
}

export async function getJobMetrics() {
  const [queued, running, completed, failed, cancelled, workers, queue] = await Promise.all([
    prisma.job.count({ where: { status: { in: ['queued', 'waiting', 'scheduled'] } } }).catch(() => 0),
    prisma.job.count({ where: { status: 'running' } }).catch(() => 0),
    prisma.job.count({ where: { status: 'completed' } }).catch(() => 0),
    prisma.job.count({ where: { status: 'failed' } }).catch(() => 0),
    prisma.job.count({ where: { status: 'cancelled' } }).catch(() => 0),
    prisma.workerNode?.findMany({ orderBy: { heartbeatAt: 'desc' }, take: 50 }).catch(() => []) || [],
    getQueueStats()
  ]);
  await prisma.queueMetric?.create({ data: { queueName: queue.queue || 'popiplug:jobs', status: queue.status, length: Number(queue.length || 0), delayed: Number(queue.delayed || 0), deadLetter: Number(queue.deadLetter || 0), metadata: queue } }).catch(() => null);
  return { queued, running, completed, failed, cancelled, workers, queue };
}






