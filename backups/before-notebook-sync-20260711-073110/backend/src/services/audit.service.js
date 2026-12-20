import { prisma } from '../db/prisma.js';

function clean(value) { return value === undefined ? null : value; }
function take(query = {}, fallback = 100) { return Math.min(Math.max(Number(query.limit || fallback), 1), 500); }

export function auditFilters(query = {}, workspace = null) {
  const where = {};
  const orgId = query.organizationId || workspace?.organizationId || null;
  if (orgId) where.organizationId = String(orgId);
  if (query.workspaceId || workspace?.id) where.workspaceId = String(query.workspaceId || workspace.id);
  if (query.teamId || workspace?.teamId) where.teamId = String(query.teamId || workspace.teamId);
  if (query.projectId || workspace?.projectId) where.projectId = String(query.projectId || workspace.projectId);
  if (query.userId) where.userId = String(query.userId);
  if (query.action) where.action = { contains: String(query.action), mode: 'insensitive' };
  if (query.resourceType) where.resourceType = String(query.resourceType);
  if (query.resourceId) where.resourceId = String(query.resourceId);
  if (query.severity) where.severity = String(query.severity);
  if (query.provider) where.provider = String(query.provider);
  if (query.billingEvent) where.billingEvent = String(query.billingEvent);
  if (query.from || query.to) where.createdAt = { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) };
  return where;
}

export async function recordAuditEvent({ workspace = null, user = null, req = null, action, resourceType = null, resourceId = null, severity = 'info', provider = null, apiKeyId = null, billingEvent = null, metadata = {} }) {
  if (!action) return null;
  const data = {
    organizationId: clean(workspace?.organizationId),
    workspaceType: clean(workspace?.type),
    workspaceId: clean(workspace?.id),
    teamId: clean(workspace?.teamId),
    projectId: clean(workspace?.projectId),
    userId: clean(user?.id),
    action,
    resourceType,
    resourceId,
    severity,
    ipAddress: req?.ip || null,
    userAgent: req?.headers?.['user-agent'] || null,
    apiKeyId,
    provider,
    billingEvent,
    metadata
  };
  const event = await prisma.auditEvent?.create({ data }).catch(() => null);
  await prisma.organizationAuditLog?.create({ data: { organizationId: data.organizationId, userId: data.userId, action, targetType: resourceType, targetId: resourceId, metadata: { ...metadata, severity, source: 'mission_48_audit' } } }).catch(() => null);
  return event;
}

export async function listAuditEvents({ query = {}, workspace = null }) {
  const where = auditFilters(query, workspace);
  const events = await prisma.auditEvent?.findMany({ where, orderBy: { createdAt: 'desc' }, take: take(query) }).catch(() => []);
  return { events, filters: where, views: ['timeline', 'table', 'activity_feed'], exports: ['csv', 'json'] };
}

export async function exportAuditEvents({ user, workspace, query = {}, format = 'json' }) {
  const filters = auditFilters(query, workspace);
  const exportRow = await prisma.auditExport?.create({ data: { organizationId: workspace?.organizationId || null, userId: user?.id || null, format: ['csv', 'json'].includes(format) ? format : 'json', status: 'completed', filters, completedAt: new Date(), expiresAt: new Date(Date.now() + 7 * 86400000) } }).catch(() => null);
  await recordAuditEvent({ workspace, user, action: 'audit.export.created', resourceType: 'audit_export', resourceId: exportRow?.id || null, metadata: { format, filters } });
  return { export: exportRow, format, filters };
}

export async function auditSummary({ workspace = null } = {}) {
  const where = auditFilters({}, workspace);
  const [total, high, recent] = await Promise.all([
    prisma.auditEvent?.count({ where }).catch(() => 0),
    prisma.auditEvent?.count({ where: { ...where, severity: { in: ['high', 'critical'] } } }).catch(() => 0),
    prisma.auditEvent?.findMany({ where, orderBy: { createdAt: 'desc' }, take: 10 }).catch(() => [])
  ]);
  return { total, highSeverity: high, recent };
}
