import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { getAiProviderManager } from '../providers/index.js';
import { enforceGovernance } from './governance-enforcer.service.js';

const DEFAULT_TIMEOUT_MS = Number(process.env.AI_ROUTER_TIMEOUT_MS || process.env.AI_PROVIDER_TIMEOUT_MS || 120000);
const DEFAULT_MAX_RETRIES = Number(process.env.AI_ROUTER_MAX_RETRIES || 2);
const MAX_AUDIT = Number(process.env.AI_ROUTER_AUDIT_LIMIT || 500);

function mean(values) {
  const list = values.filter((value) => Number.isFinite(value));
  return list.length ? Math.round(list.reduce((sum, value) => sum + value, 0) / list.length) : 0;
}

function percentileFailures(events, status) {
  if (!events.length) return 0;
  return events.filter((event) => event.status === status).length / events.length;
}

function capabilityMatches(provider, operation) {
  const capabilities = provider.capabilities || [];
  return !capabilities.length || capabilities.includes(operation) || capabilities.includes('generate');
}

function sanitizeContext(context = {}) {
  return {
    userId: context.userId || null,
    jobId: context.jobId || null,
    requestId: context.requestId || context.traceId || null,
    apiKeyId: context.apiKeyId || null,
    source: context.source || 'api',
    timeoutMs: context.timeoutMs || null,
    maxRetries: context.maxRetries || null,
    optimizer: context.optimizer || null,
    preferredProvider: context.preferredProvider || null,
    preferredModel: context.preferredModel || null
  };
}

export class AiRouter {
  constructor({ manager = null } = {}) {
    this.manager = manager || getAiProviderManager();
    this.health = new Map();
    this.audit = [];
  }

  listProviders() {
    return this.manager.list({ includeDisabled: true }).map((provider) => ({
      ...provider,
      health: this.getProviderHealth(provider.id),
      isolated: true
    }));
  }

  getProviderHealth(providerId) {
    const events = this.health.get(providerId) || [];
    const successes = events.filter((event) => event.status === 'success').length;
    const failures = events.filter((event) => event.status === 'error').length;
    const timeouts = events.filter((event) => event.status === 'timeout').length;
    const runtimes = events.map((event) => event.runtimeMs || 0);
    const queueTimes = events.map((event) => event.queueTimeMs || 0);
    const latency = mean(events.map((event) => event.latencyMs || event.runtimeMs || 0));
    const total = events.length;
    return {
      availability: total ? successes / total : 1,
      latencyMs: latency,
      errorRate: total ? failures / total : 0,
      queueTimeMs: mean(queueTimes),
      runtimeMs: mean(runtimes),
      successRate: total ? successes / total : 1,
      timeoutRate: total ? timeouts / total : 0,
      samples: total,
      status: failures && !successes ? 'degraded' : 'ok'
    };
  }

  status() {
    const providers = this.listProviders();
    const degraded = providers.filter((provider) => provider.health.status !== 'ok').length;
    return {
      status: degraded ? 'degraded' : 'ok',
      providers: providers.length,
      degraded,
      flow: ['user', 'ai-router', 'provider-selection', 'model-selection', 'execution', 'fallback', 'job-engine', 'storage', 'response'],
      security: {
        apiKeyIsolation: true,
        providerIsolation: true,
        auditLogs: true,
        retryProtection: true,
        rateLimiting: true
      }
    };
  }

  async listModels() {
    const models = await prisma.aiModel?.findMany({
      include: { provider: true, category: true, pricing: { where: { active: true }, take: 3 } },
      orderBy: [{ status: 'asc' }, { name: 'asc' }]
    }).catch(() => []);
    return models || [];
  }

  async selectModel({ category, operation, preferredModel = null } = {}) {
    const where = {
      status: { in: ['active', 'beta'] },
      ...(category ? { category: { slug: category } } : {})
    };
    const models = await prisma.aiModel?.findMany({
      where,
      include: { provider: true, category: true, pricing: { where: { active: true }, take: 1 } },
      orderBy: [{ creditsCost: 'asc' }, { name: 'asc' }]
    }).catch(() => []) || [];
    return models.find((model) => model.slug === preferredModel || model.id === preferredModel)
      || models.find((model) => !operation || (model.tags || []).includes(operation))
      || models[0]
      || null;
  }

  selectProviders({ category, operation, preferredProvider = null, optimizer = null, model = null } = {}) {
    const rawProviders = this.manager.getAvailable(category).filter((provider) => capabilityMatches(provider, operation));
    const selected = preferredProvider
      ? rawProviders.filter((provider) => provider.id === preferredProvider).concat(rawProviders.filter((provider) => provider.id !== preferredProvider))
      : rawProviders;

    const scored = selected.map((provider) => {
      const health = this.getProviderHealth(provider.id);
      const modelCost = Number(model?.creditsCost || model?.pricing?.[0]?.creditsCost || 0);
      const costPenalty = model?.provider?.code && !provider.id.includes(model.provider.code) ? 5 : 0;
      return {
        provider,
        score: Number(provider.priority || 100) + (optimizer === 'latency' ? health.latencyMs / 100 : 0) + (optimizer === 'cost' ? modelCost + costPenalty : 0) + health.errorRate * 100
      };
    });

    return scored.sort((a, b) => a.score - b.score || b.provider.weight - a.provider.weight).map((item) => item.provider);
  }

  async execute(category, operation, payload = {}, context = {}) {
    const routeContext = sanitizeContext(context);
    const traceId = routeContext.requestId || `router_${crypto.randomBytes(12).toString('hex')}`;
    const maxRetries = Math.max(0, Math.min(Number(routeContext.maxRetries ?? DEFAULT_MAX_RETRIES), Number(process.env.AI_ROUTER_RETRY_HARD_LIMIT || 5)));
    const model = await this.selectModel({ category, operation, preferredModel: routeContext.preferredModel || payload.model });
    const providers = this.selectProviders({ category, operation, preferredProvider: routeContext.preferredProvider || payload.provider, optimizer: routeContext.optimizer, model });

    if (!providers.length) {
      throw Object.assign(new Error(`No routed AI provider for ${category}/${operation}.`), { statusCode: 503, code: 'ai_router_no_provider' });
    }

    const attempts = [];
    for (const provider of providers.slice(0, maxRetries + 1)) {
      const queuedAt = Date.now();
      const startedAt = Date.now();
      try {
        const timeoutMs = Number(routeContext.timeoutMs || provider.timeoutMs || DEFAULT_TIMEOUT_MS);
        const signal = AbortSignal.timeout(timeoutMs);
        const safePayload = { ...payload, providerApiKey: undefined, apiKey: undefined, secret: undefined };
        const result = await provider.execute({ operation, payload: safePayload, signal, context: { ...routeContext, traceId, modelId: model?.id || null } });
        const runtimeMs = Date.now() - startedAt;
        const log = await this.recordAttempt({ traceId, category, operation, provider, model, status: 'success', queueTimeMs: startedAt - queuedAt, runtimeMs, latencyMs: runtimeMs, context: routeContext });
        return { router: 'ai-router', traceId, provider: provider.id, model: model?.slug || payload.model || null, category, operation, result, attempts: attempts.concat(log) };
      } catch (error) {
        const runtimeMs = Date.now() - startedAt;
        const status = error.name === 'TimeoutError' || /timeout/i.test(error.message || '') ? 'timeout' : 'error';
        const log = await this.recordAttempt({ traceId, category, operation, provider, model, status, queueTimeMs: startedAt - queuedAt, runtimeMs, latencyMs: runtimeMs, error: error.code || error.message, context: routeContext });
        attempts.push(log);
      }
    }

    throw Object.assign(new Error(`AI Router exhausted providers for ${category}/${operation}.`), { statusCode: 502, code: 'ai_router_fallback_exhausted', attempts });
  }

  async recordAttempt(entry) {
    const event = {
      traceId: entry.traceId,
      category: entry.category,
      operation: entry.operation,
      providerId: entry.provider.id,
      modelId: entry.model?.id || null,
      modelSlug: entry.model?.slug || null,
      status: entry.status,
      queueTimeMs: entry.queueTimeMs,
      runtimeMs: entry.runtimeMs,
      latencyMs: entry.latencyMs,
      error: entry.error || null,
      createdAt: new Date().toISOString()
    };

    const events = this.health.get(entry.provider.id) || [];
    events.push(event);
    if (events.length > 200) events.splice(0, events.length - 200);
    this.health.set(entry.provider.id, events);

    this.audit.unshift({ ...event, context: entry.context });
    if (this.audit.length > MAX_AUDIT) this.audit.length = MAX_AUDIT;

    const providerRecord = await prisma.aiProvider?.findFirst({ where: { OR: [{ code: entry.provider.id }, { name: entry.provider.name }] } }).catch(() => null);
    if (providerRecord) {
      const health = this.getProviderHealth(entry.provider.id);
      await prisma.providerHealth?.create({
        data: {
          providerId: providerRecord.id,
          status: health.status,
          latencyMs: health.latencyMs,
          uptimePct: health.availability,
          errorRate: health.errorRate,
          message: entry.error || null,
          metadata: { queueTimeMs: health.queueTimeMs, runtimeMs: health.runtimeMs, successRate: health.successRate, timeoutRate: health.timeoutRate, traceId: entry.traceId }
        }
      }).catch(() => null);
    }
    await prisma.systemLog?.create({ data: { level: entry.status === 'success' ? 'info' : 'error', source: 'ai-router', message: `router.${entry.status}`, metadata: event } }).catch(() => null);
    return event;
  }

  getAudit(limit = 100) {
    return this.audit.slice(0, Math.min(Number(limit) || 100, MAX_AUDIT));
  }

  async syncRegistry() {
    const providers = this.listProviders();
    let updated = 0;
    for (const provider of providers) {
      await prisma.aiProvider?.upsert({
        where: { code: provider.id },
        update: { name: provider.name, status: provider.enabled ? 'active' : 'disabled', supportedCategories: [provider.category], tags: provider.capabilities || [] },
        create: { code: provider.id, name: provider.name, status: provider.enabled ? 'active' : 'disabled', supportedCategories: [provider.category], tags: provider.capabilities || [] }
      }).then(() => { updated += 1; }).catch(() => null);
    }
    return { providers: updated, syncedAt: new Date().toISOString() };
  }
}

export const aiRouter = new AiRouter();

export function getAiRouter() {
  return aiRouter;
}

export async function executeAiRouter(category, operation, payload, context = {}) {
  const workspace = context.workspace || payload?.workspace || null;
  if (workspace) {
    await enforceGovernance({ user: { id: context.userId || payload?.userId || null }, workspace, action: `ai.${operation}`, permission: 'models.read', targetType: 'ai_operation', targetId: operation, payload: { ...payload, model: context.preferredModel, provider: context.preferredProvider }, provider: context.preferredProvider || null, credits: Number(payload?.cost || payload?.estimatedCredits || 0), skipApproval: false });
  }
  return aiRouter.execute(category, operation, payload, context);
}



