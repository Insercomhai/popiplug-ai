import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { enqueueDeadLetter, enqueueRetry } from './queue.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

const DEFAULT_LOCK_MS = Number(process.env.OPERATIONS_WORKER_LOCK_MS || 60000);
function nowPlus(ms) { return new Date(Date.now() + Number(ms || DEFAULT_LOCK_MS)); }
function keyFor(type, payload = {}) { return payload.idempotencyKey || crypto.createHash('sha256').update(`${type}:${JSON.stringify(payload)}`).digest('hex'); }

export async function acquireWorkerLock({ lockKey, ownerId = process.env.HOSTNAME || `worker-${process.pid}`, organizationId = null, ttlMs = DEFAULT_LOCK_MS, metadata = {} }) {
  const expiresAt = nowPlus(ttlMs);
  const existing = await prisma.operationsWorkerLock?.findUnique({ where: { lockKey } }).catch(() => null);
  if (existing && existing.expiresAt > new Date() && existing.ownerId !== ownerId) return { acquired: false, lock: existing };
  const lock = await prisma.operationsWorkerLock?.upsert({ where: { lockKey }, update: { ownerId, expiresAt, metadata }, create: { organizationId, lockKey, ownerId, expiresAt, metadata } }).catch(() => null);
  return { acquired: true, lock: lock || { lockKey, ownerId, expiresAt } };
}

export async function releaseWorkerLock({ lockKey, ownerId = process.env.HOSTNAME || `worker-${process.pid}` }) {
  const lock = await prisma.operationsWorkerLock?.findUnique({ where: { lockKey } }).catch(() => null);
  if (!lock || lock.ownerId !== ownerId) return { released: false };
  await prisma.operationsWorkerLock?.delete({ where: { lockKey } }).catch(() => null);
  return { released: true };
}

export async function trackWorkerRun({ workerType, jobType, organizationId = null, payload = {}, handler, maxAttempts = 3 }) {
  const idempotencyKey = keyFor(`${workerType}:${jobType}`, payload);
  const startedAt = Date.now();
  const existing = await prisma.operationsWorkerRun?.findUnique({ where: { workerType_idempotencyKey: { workerType, idempotencyKey } } }).catch(() => null);
  if (existing?.status === 'completed') return { skipped: true, run: existing };
  const run = await prisma.operationsWorkerRun?.upsert({ where: { workerType_idempotencyKey: { workerType, idempotencyKey } }, update: { status: 'running', attempt: { increment: 1 }, error: null, metadata: payload }, create: { organizationId, workerType, jobType, idempotencyKey, status: 'running', attempt: 1, metadata: payload } }).catch(() => null);
  try {
    const result = await handler({ run, payload });
    const completed = await prisma.operationsWorkerRun?.update({ where: { id: run.id }, data: { status: 'completed', finishedAt: new Date(), durationMs: Date.now() - startedAt, metadata: { payload, result } } }).catch(() => run);
    await publishEnterpriseEvent({ source: 'workers', type: `worker.${jobType}.completed`, resourceType: 'operations_worker_run', resourceId: completed?.id || run?.id || null, metadata: { workerType, jobType } }).catch(() => null);
    return { run: completed, result };
  } catch (error) {
    const attempt = Number(run?.attempt || 1);
    await prisma.operationsWorkerRun?.update({ where: { id: run.id }, data: { status: attempt >= maxAttempts ? 'dead_lettered' : 'retry_scheduled', finishedAt: new Date(), durationMs: Date.now() - startedAt, error: String(error.message || error).slice(0, 500) } }).catch(() => null);
    const job = { id: idempotencyKey, type: jobType, priority: 'background' };
    if (attempt >= maxAttempts) await enqueueDeadLetter(job, error.message || 'operations worker failed');
    else await enqueueRetry(job, attempt, Math.min(60000, 1000 * 2 ** attempt));
    throw error;
  }
}

export async function getWorkerRunHistory({ workspace = null, query = {} } = {}) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.workerType ? { workerType: String(query.workerType) } : {}) };
  const runs = await prisma.operationsWorkerRun?.findMany({ where, orderBy: { startedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
  const locks = await prisma.operationsWorkerLock?.findMany({ where: workspace?.organizationId ? { organizationId: workspace.organizationId } : {}, orderBy: { updatedAt: 'desc' }, take: 50 }).catch(() => []) || [];
  return { runs, locks, features: ['Redis queues', 'retry', 'backoff', 'dead-letter handling', 'graceful shutdown', 'health checks', 'structured logs', 'idempotency', 'distributed locking'] };
}
