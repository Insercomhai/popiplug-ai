import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';

const EVENT_SOURCES = ['workflow', 'creator', 'marketplace', 'community', 'billing', 'security', 'compliance', 'audit', 'ai_router', 'workers', 'providers', 'notifications', 'governance'];
function scopedWhere(workspace = null) { return workspace?.organizationId ? { organizationId: workspace.organizationId } : {}; }
function eventScope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null }; }

export async function publishEnterpriseEvent({ workspace = null, user = null, req = null, source = 'governance', type, severity = 'info', resourceType = null, resourceId = null, provider = null, workerId = null, traceId = null, latencyMs = null, credits = 0, costCents = 0, metadata = {} }) {
  const cleanType = String(type || '').trim();
  if (!cleanType) throw Object.assign(new Error('Enterprise event type is required.'), { statusCode: 400, code: 'enterprise_event_type_required' });
  const payload = { ...eventScope(workspace), userId: user?.id || null, source: EVENT_SOURCES.includes(source) ? source : 'governance', type: cleanType, severity, resourceType, resourceId, provider, workerId, traceId, latencyMs: latencyMs == null ? null : Number(latencyMs), credits: Number(credits || 0), costCents: Number(costCents || 0), metadata };
  const event = await prisma.enterpriseEvent?.create({ data: payload }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: `enterprise.event.${cleanType}`, resourceType: 'enterprise_event', resourceId: event?.id || null, severity, metadata: { source: payload.source, provider, workerId, traceId } }).catch(() => null);
  return event || { id: null, ...payload, createdAt: new Date() };
}

export async function listEnterpriseEvents({ workspace = null, query = {} }) {
  const where = { ...scopedWhere(workspace), ...(query.source ? { source: String(query.source) } : {}), ...(query.type ? { type: String(query.type) } : {}), ...(query.severity ? { severity: String(query.severity) } : {}) };
  const events = await prisma.enterpriseEvent?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 500) }).catch(() => []) || [];
  return { events, sources: EVENT_SOURCES };
}

export async function getLiveEventTimeline({ workspace = null, limit = 50 } = {}) {
  const { events } = await listEnterpriseEvents({ workspace, query: { limit } });
  return { events, total: events.length, live: true, generatedAt: new Date().toISOString() };
}

export function eventSources() { return EVENT_SOURCES; }
