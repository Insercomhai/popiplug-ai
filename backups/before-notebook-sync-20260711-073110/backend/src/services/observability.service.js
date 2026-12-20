import { prisma } from '../db/prisma.js';
import { getAiProviderManager } from '../providers/index.js';
import { getAiUsageMetrics, getPerformanceMetrics, getErrorMetrics } from './analytics.service.js';
import { getWorkerHealth } from './worker-health.service.js';
import { listEnterpriseEvents } from './event-stream.service.js';

function scopedWhere(workspace = null) { return workspace?.organizationId ? { organizationId: workspace.organizationId } : {}; }
function rate(success, errors) { const total = Number(success || 0) + Number(errors || 0); return total ? Math.round((Number(success || 0) / total) * 10000) / 100 : 100; }

export async function getProviderHealth({ workspace = null } = {}) {
  const logs = getAiProviderManager().getLogs?.(500) || [];
  const providers = getAiProviderManager().list?.() || [];
  const health = providers.map((provider) => {
    const providerLogs = logs.filter((log) => log.providerId === provider.id);
    const success = providerLogs.filter((log) => log.status === 'success').length;
    const errors = providerLogs.filter((log) => log.status === 'error').length;
    const latencies = providerLogs.map((log) => Number(log.latencyMs || 0)).filter(Boolean);
    const averageLatency = latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : 0;
    return { providerId: provider.id, category: provider.category, enabled: provider.enabled, status: provider.enabled ? (errors > success && errors > 0 ? 'degraded' : 'ok') : 'disabled', successRate: rate(success, errors), failureRate: 100 - rate(success, errors), averageLatency };
  });
  await Promise.all(health.map((item) => prisma.providerHealthHistory?.create({ data: { organizationId: workspace?.organizationId || null, providerId: item.providerId, status: item.status, successRate: item.successRate, failureRate: item.failureRate, averageLatency: item.averageLatency, metadata: { category: item.category, enabled: item.enabled } } }).catch(() => null)));
  return { providers: health, generatedAt: new Date().toISOString() };
}

export async function getWorkerOperationsHealth({ workspace = null } = {}) {
  const health = await getWorkerHealth({ includeWorkers: true }).catch((error) => ({ status: 'error', checks: {}, error: error.message }));
  const queueDepth = Number(health?.checks?.queueStats?.waiting || health?.checks?.queueStats?.delayed || 0);
  const activeJobs = Number(health?.checks?.queueStats?.active || 0);
  await prisma.workerHealthHistory?.create({ data: { organizationId: workspace?.organizationId || null, workerType: health?.config?.workerType || 'media', status: health.status || 'unknown', queueDepth, activeJobs, averageQueueMs: Number(health?.checks?.queueStats?.averageQueueMs || 0), metadata: health } }).catch(() => null);
  return { health, queue: health?.checks?.queueStats || {}, generatedAt: new Date().toISOString() };
}

export async function getObservabilityDashboard({ workspace = null } = {}) {
  const [events, providers, workers, aiUsage, performance, errors, alerts] = await Promise.all([
    listEnterpriseEvents({ workspace, query: { limit: 50 } }),
    getProviderHealth({ workspace }),
    getWorkerOperationsHealth({ workspace }),
    getAiUsageMetrics(7),
    getPerformanceMetrics(7),
    getErrorMetrics(7),
    prisma.alertEvent?.findMany({ where: scopedWhere(workspace), orderBy: { triggeredAt: 'desc' }, take: 25 }).catch(() => []) || []
  ]);
  const providerTotals = providers.providers.reduce((acc, item) => { acc.successRate += item.successRate; acc.failureRate += item.failureRate; acc.latency += item.averageLatency; return acc; }, { successRate: 0, failureRate: 0, latency: 0 });
  const providerCount = Math.max(1, providers.providers.length);
  return { timeline: events.events, providers: providers.providers, workers: workers.health, queues: workers.queue, ai: { successRate: Math.round(providerTotals.successRate / providerCount), failureRate: Math.round(providerTotals.failureRate / providerCount), averageGenerationTime: aiUsage.averageProcessingMs || 0, averageQueueTime: workers.queue.averageQueueMs || 0, averageCost: 0, averageCredits: 0, usage: aiUsage }, performance, errors, alerts, heatmap: errors.errors || [] };
}

export async function recordSystemHealth({ workspace = null, source = 'operations', component = 'api', status = 'ok', latencyMs = null, errorRate = 0, metadata = {} }) {
  return prisma.systemHealth?.create({ data: { organizationId: workspace?.organizationId || null, source, component, status, latencyMs, errorRate, metadata } }).catch(() => ({ source, component, status, latencyMs, errorRate, metadata, checkedAt: new Date() }));
}
