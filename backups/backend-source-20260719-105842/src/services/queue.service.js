import Redis from 'ioredis';

let redis;
const queueName = process.env.REDIS_QUEUE_NAME || process.env.JOBS_QUEUE || 'popiplug:jobs';
const delayedQueueName = `${queueName}:delayed`;
const retryQueueName = `${queueName}:retry`;
const deadLetterQueueName = `${queueName}:dead`;
const cancelQueueName = `${queueName}:cancel`;
const priorityRank = { critical: 0, high: 1, normal: 2, low: 3, background: 4 };

function getRedis() {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379', {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false
    });
  }
  return redis;
}

export function normalizePriority(priority = null, user = null) {
  if (!priority && user?.plan && ['pro', 'premium', 'enterprise'].includes(String(user.plan).toLowerCase())) return 'high';
  const requested = String(priority || 'normal').toLowerCase();
  if (['critical', 'high', 'normal', 'low', 'background'].includes(requested)) return requested;
  return 'normal';
}

export function priorityScore(priority = 'normal', scheduledAt = null) {
  const rank = priorityRank[normalizePriority(priority)] ?? priorityRank.normal;
  const time = scheduledAt ? new Date(scheduledAt).getTime() : Date.now();
  return rank * 10_000_000_000_000 + time;
}

export async function readyClient() {
  const client = getRedis();
  if (client.status === 'wait' || client.status === 'end') await client.connect();
  return client;
}

export async function enqueueJob(job, options = {}) {
  const payload = JSON.stringify({ id: job.id, type: job.type, priority: job.priority || options.priority || 'normal', createdAt: new Date().toISOString() });
  const scheduledAt = job.scheduledAt || options.scheduledAt || null;
  try {
    const client = await readyClient();
    if (scheduledAt && new Date(scheduledAt).getTime() > Date.now()) {
      await client.zadd(delayedQueueName, new Date(scheduledAt).getTime(), payload);
      return { status: 'scheduled', provider: 'redis', queue: delayedQueueName, scheduledAt };
    }
    await client.zadd(queueName, priorityScore(job.priority || options.priority), payload);
    return { status: 'queued', provider: 'redis', queue: queueName, priority: job.priority || options.priority || 'normal' };
  } catch (error) {
    return { status: 'queued_without_redis', provider: 'memory-fallback', queue: queueName, message: error.message };
  }
}

export async function moveDelayedJobs() {
  try {
    const client = await readyClient();
    const due = await client.zrangebyscore(delayedQueueName, 0, Date.now());
    for (const item of due) {
      const payload = JSON.parse(item);
      await client.zadd(queueName, priorityScore(payload.priority), item);
      await client.zrem(delayedQueueName, item);
    }
    return due.length;
  } catch {
    return 0;
  }
}

export async function dequeueJob(workerKind = 'generic') {
  await moveDelayedJobs();
  try {
    const client = await readyClient();
    const items = await client.zpopmin(queueName, 1);
    if (!items.length) return null;
    return JSON.parse(items[0]);
  } catch {
    return null;
  }
}

export async function enqueueRetry(job, attempt, delayMs) {
  const payload = JSON.stringify({ id: job.id, type: job.type, priority: job.priority || 'normal', attempt, retryAt: new Date(Date.now() + delayMs).toISOString() });
  try {
    const client = await readyClient();
    await client.zadd(retryQueueName, Date.now() + delayMs, payload);
    await client.zadd(delayedQueueName, Date.now() + delayMs, payload);
    return { status: 'retry_scheduled', queue: retryQueueName, delayMs };
  } catch (error) {
    return { status: 'retry_without_redis', message: error.message };
  }
}

export async function enqueueDeadLetter(job, reason) {
  try {
    const client = await readyClient();
    await client.lpush(deadLetterQueueName, JSON.stringify({ id: job.id, reason, createdAt: new Date().toISOString() }));
    return { status: 'dead_lettered', queue: deadLetterQueueName };
  } catch (error) {
    return { status: 'dead_letter_without_redis', message: error.message };
  }
}

export async function enqueueCancellation(jobId) {
  try {
    const client = await readyClient();
    await client.lpush(cancelQueueName, JSON.stringify({ id: jobId, createdAt: new Date().toISOString() }));
    return { status: 'cancel_queued', queue: cancelQueueName };
  } catch (error) {
    return { status: 'cancel_without_redis', message: error.message };
  }
}

export async function getQueueStats() {
  try {
    const client = await readyClient();
    const [length, delayed, retry, deadLetter, cancel] = await Promise.all([
      client.zcard(queueName), client.zcard(delayedQueueName), client.zcard(retryQueueName), client.llen(deadLetterQueueName), client.llen(cancelQueueName)
    ]);
    return { status: 'ok', provider: 'redis', queue: queueName, length, delayed, retry, deadLetter, cancel };
  } catch (error) {
    return { status: 'error', provider: 'memory-fallback', queue: queueName, length: null, delayed: null, retry: null, deadLetter: null, cancel: null, message: error.message };
  }
}

export async function checkQueue() {
  try {
    const client = await readyClient();
    const pong = await client.ping();
    return pong === 'PONG' ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}

export { queueName, delayedQueueName, retryQueueName, deadLetterQueueName, cancelQueueName };

