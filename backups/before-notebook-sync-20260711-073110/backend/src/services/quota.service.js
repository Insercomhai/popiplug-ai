import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';
function periodStart(date = new Date(), period = 'day') { const value = new Date(date); value.setUTCHours(0, 0, 0, 0); if (period === 'month') value.setUTCDate(1); return value; }
function statusError(message, statusCode = 400, code = 'quota_error') { return Object.assign(new Error(message), { statusCode, code }); }

export async function listQuotas({ query = {}, workspace = null }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.resource ? { resource: String(query.resource) } : {}) };
  const [policies, usage] = await Promise.all([
    prisma.quotaPolicy?.findMany({ where, orderBy: { resource: 'asc' }, take: 200 }).catch(() => []),
    prisma.quotaUsage?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}) }, orderBy: { updatedAt: 'desc' }, take: 200 }).catch(() => [])
  ]);
  return { policies, usage, resources: ['images', 'videos', 'audio', 'tokens', 'workflow_runs', 'concurrent_jobs', 'storage', 'api_requests', 'marketplace_uploads', 'community_posts'] };
}

export async function createQuotaPolicy({ user, workspace, body = {}, req = null }) {
  const resource = String(body.resource || '').trim();
  if (!resource) throw statusError('Quota resource is required.', 400, 'quota_resource_required');
  const policy = await prisma.quotaPolicy.create({ data: { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, userId: body.userId || null, resource, period: body.period || 'day', limit: Math.max(0, Number(body.limit || 0)), status: body.status || 'active', metadata: body.metadata || {} } });
  await recordAuditEvent({ workspace, user, req, action: 'quota.policy.created', resourceType: 'quota_policy', resourceId: policy.id });
  return policy;
}

export async function checkQuota({ workspace, resource, amount = 1 }) {
  const policy = await prisma.quotaPolicy?.findFirst({ where: { resource, status: 'active', OR: [{ organizationId: workspace?.organizationId || null }, { workspaceId: workspace?.id || null }, { teamId: workspace?.teamId || null }, { projectId: workspace?.projectId || null }, { userId: workspace?.userId || null }] }, orderBy: { updatedAt: 'desc' } }).catch(() => null);
  if (!policy || policy.limit <= 0) return { allowed: true, policy: null };
  const start = periodStart(new Date(), policy.period);
  const usage = await prisma.quotaUsage?.findFirst({ where: { organizationId: workspace?.organizationId || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, userId: workspace?.userId || null, resource, periodStart: start } }).catch(() => null);
  const used = Number(usage?.used || 0);
  return { allowed: used + Number(amount || 1) <= policy.limit, policy, used, requested: amount, remaining: Math.max(0, policy.limit - used) };
}

export async function consumeQuota({ user, workspace, resource, amount = 1, req = null, metadata = {} }) {
  const check = await checkQuota({ workspace, resource, amount });
  if (!check.allowed) throw statusError('Quota exceeded.', 429, 'quota_exceeded');
  const start = periodStart(new Date(), check.policy?.period || 'day');
  const data = { organizationId: workspace?.organizationId || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, userId: workspace?.userId || user?.id || null, resource, periodStart: start };
  const usage = await prisma.quotaUsage?.upsert({ where: { organizationId_workspaceId_teamId_projectId_userId_resource_periodStart: data }, update: { used: { increment: Number(amount || 1) }, metadata }, create: { ...data, used: Number(amount || 1), metadata } }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: 'quota.consumed', resourceType: 'quota_usage', resourceId: usage?.id || null, metadata: { resource, amount } });
  return { usage, check };
}
