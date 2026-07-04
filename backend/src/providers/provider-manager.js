const DEFAULT_TIMEOUT_MS = Number(process.env.AI_PROVIDER_TIMEOUT_MS || 120000);
const MAX_LOGS = Number(process.env.AI_PROVIDER_LOG_LIMIT || 500);

function parseList(value, fallback = []) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .concat(fallback)
    .filter((item, index, items) => items.indexOf(item) === index);
}

function createProviderError(message, details = {}) {
  return Object.assign(new Error(message), details);
}

export class AiProviderManager {
  constructor({ logger = null } = {}) {
    this.logger = logger;
    this.providers = new Map();
    this.logs = [];
    this.roundRobin = new Map();
  }

  register(provider) {
    if (!provider?.id || !provider?.category || typeof provider.execute !== 'function') {
      throw new Error('Invalid AI provider registration.');
    }

    this.providers.set(provider.id, {
      priority: 100,
      enabled: true,
      weight: 1,
      timeoutMs: DEFAULT_TIMEOUT_MS,
      ...provider
    });

    return this;
  }

  list({ includeDisabled = true } = {}) {
    return [...this.providers.values()]
      .filter((provider) => includeDisabled || provider.enabled)
      .map((provider) => ({
        id: provider.id,
        name: provider.name,
        category: provider.category,
        enabled: Boolean(provider.enabled),
        priority: provider.priority,
        weight: provider.weight,
        timeoutMs: provider.timeoutMs,
        capabilities: provider.capabilities || []
      }))
      .sort((a, b) => a.category.localeCompare(b.category) || a.priority - b.priority || a.id.localeCompare(b.id));
  }

  getLogs(limit = 100) {
    return this.logs.slice(-limit);
  }

  configure(id, config = {}) {
    const provider = this.providers.get(id);
    if (!provider) {
      throw Object.assign(new Error(`AI provider not found: ${id}`), { statusCode: 404, code: 'ai_provider_not_found' });
    }

    const updates = {};
    if (config.enabled !== undefined) updates.enabled = Boolean(config.enabled);
    if (config.priority !== undefined) updates.priority = Number(config.priority);
    if (config.weight !== undefined) updates.weight = Math.max(1, Number(config.weight));
    if (config.timeoutMs !== undefined) updates.timeoutMs = Math.max(1000, Number(config.timeoutMs));
    this.providers.set(id, { ...provider, ...updates });
    return this.list().find((item) => item.id === id);
  }

  getAvailable(category) {
    const order = parseList(process.env[`AI_${String(category).toUpperCase()}_PROVIDER_ORDER`]);
    const providers = [...this.providers.values()]
      .filter((provider) => provider.category === category && provider.enabled)
      .sort((a, b) => {
        const orderA = order.includes(a.id) ? order.indexOf(a.id) : Number.MAX_SAFE_INTEGER;
        const orderB = order.includes(b.id) ? order.indexOf(b.id) : Number.MAX_SAFE_INTEGER;
        return orderA - orderB || a.priority - b.priority || b.weight - a.weight || a.id.localeCompare(b.id);
      });

    return this.applyBalance(category, providers);
  }

  applyBalance(category, providers) {
    const strategy = String(process.env.AI_PROVIDER_BALANCE_STRATEGY || 'priority').toLowerCase();
    if (strategy !== 'round-robin' || providers.length < 2) {
      return providers;
    }

    const firstPriority = providers[0].priority;
    const samePriority = providers.filter((provider) => provider.priority === firstPriority);
    const rest = providers.filter((provider) => provider.priority !== firstPriority);
    const pointer = this.roundRobin.get(category) || 0;
    const rotated = samePriority.slice(pointer).concat(samePriority.slice(0, pointer));
    this.roundRobin.set(category, (pointer + 1) % samePriority.length);
    return rotated.concat(rest);
  }

  async execute(category, operation, payload = {}, context = {}) {
    const providers = this.getAvailable(category);
    if (!providers.length) {
      throw createProviderError(`No enabled AI provider for category ${category}.`, {
        statusCode: 503,
        code: 'ai_provider_unavailable'
      });
    }

    const attempts = [];
    for (const provider of providers) {
      const startedAt = Date.now();
      try {
        const timeoutMs = Number(context.timeoutMs || provider.timeoutMs || DEFAULT_TIMEOUT_MS);
        const signal = AbortSignal.timeout(timeoutMs);
        const result = await provider.execute({ operation, payload, signal, context });
        const log = this.log({
          category,
          operation,
          providerId: provider.id,
          status: 'success',
          durationMs: Date.now() - startedAt
        });

        return {
          provider: provider.id,
          category,
          operation,
          result,
          attempts: attempts.concat(log)
        };
      } catch (error) {
        const log = this.log({
          category,
          operation,
          providerId: provider.id,
          status: 'error',
          durationMs: Date.now() - startedAt,
          error: error.code || error.message
        });
        attempts.push(log);
        this.logger?.warn?.({ error, provider: provider.id, category, operation }, 'AI provider failed');
      }
    }

    throw createProviderError(`All AI providers failed for category ${category}.`, {
      statusCode: 502,
      code: 'ai_provider_failed',
      attempts
    });
  }

  log(entry) {
    const log = {
      ...entry,
      createdAt: new Date().toISOString()
    };

    this.logs.push(log);
    if (this.logs.length > MAX_LOGS) {
      this.logs.splice(0, this.logs.length - MAX_LOGS);
    }

    return log;
  }
}

export const aiProviderManager = new AiProviderManager();


