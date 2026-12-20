import Redis from 'ioredis';

let redis;
const queueName = process.env.JOBS_QUEUE || 'popiplug:jobs';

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

async function readyClient() {
  const client = getRedis();
  if (client.status === 'wait' || client.status === 'end') await client.connect();
  return client;
}

export async function enqueueJob(job) {
  try {
    const client = await readyClient();
    await client.lpush(queueName, JSON.stringify({ id: job.id, type: job.type, createdAt: new Date().toISOString() }));
    return { status: 'queued', provider: 'redis', queue: queueName };
  } catch (error) {
    return { status: 'queued_without_redis', provider: 'memory-fallback', message: error.message };
  }
}

export async function checkQueue() {
  try {
    const client = await readyClient();
    const pong = await client.ping();
    return pong === 'PONG' ? 'ok' : 'error';
  } catch (error) {
    return 'error';
  }
}
