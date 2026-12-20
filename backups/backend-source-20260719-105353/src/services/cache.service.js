const memoryCache = new Map();
const DEFAULT_TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS || 300);

function now() {
  return Date.now();
}

function readMemory(key) {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now()) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function writeMemory(key, value, ttlSeconds) {
  memoryCache.set(key, {
    value,
    expiresAt: now() + ttlSeconds * 1000
  });
}

export function createCacheKey(prefix, payload = {}) {
  return `${prefix}:${Buffer.from(JSON.stringify(payload)).toString('base64url')}`;
}

export async function getCache(key, redisClient) {
  const memoryValue = readMemory(key);
  if (memoryValue) return { hit: true, provider: 'memory', value: memoryValue };

  if (redisClient) {
    try {
      const value = await redisClient.get(key);
      if (value) {
        const parsed = JSON.parse(value);
        writeMemory(key, parsed, DEFAULT_TTL_SECONDS);
        return { hit: true, provider: 'redis', value: parsed };
      }
    } catch {
      return { hit: false, provider: 'memory' };
    }
  }

  return { hit: false, provider: redisClient ? 'redis' : 'memory' };
}

export async function setCache(key, value, redisClient, ttlSeconds = DEFAULT_TTL_SECONDS) {
  writeMemory(key, value, ttlSeconds);
  if (redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      return { stored: true, provider: 'redis', ttlSeconds };
    } catch {
      return { stored: true, provider: 'memory', ttlSeconds };
    }
  }

  return { stored: true, provider: 'memory', ttlSeconds };
}
