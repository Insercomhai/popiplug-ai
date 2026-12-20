import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';
function statusError(message, statusCode = 400, code = 'compliance_error') { return Object.assign(new Error(message), { statusCode, code }); }
export async function getComplianceCenter({ workspace }) {
  const organizationId = workspace?.organizationId || null;
  const [requests, events, retentionPolicies] = await Promise.all([
    prisma.complianceRequest?.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.complianceEvent?.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.retentionPolicy?.findMany({ where: { organizationId }, orderBy: { resourceType: 'asc' }, take: 100 }).catch(() => [])
  ]);
  return { frameworks: ['GDPR', 'LGPD', 'SOC2', 'ISO27001'], requests, events, retentionPolicies };
}
export async function createComplianceRequest({ user, workspace, body = {}, req = null }) {
  const type = String(body.type || '').trim();
  if (!type) throw statusError('Compliance request type is required.', 400, 'compliance_type_required');
  const request = await prisma.complianceRequest.create({ data: { organizationId: workspace?.organizationId || null, userId: user?.id || null, type, framework: String(body.framework || 'gdpr').toLowerCase(), subjectUserId: body.subjectUserId || null, request: body.request || {}, dueAt: body.dueAt ? new Date(body.dueAt) : new Date(Date.now() + 30 * 86400000) } });
  await prisma.complianceEvent?.create({ data: { organizationId: request.organizationId, requestId: request.id, framework: request.framework, eventType: `${type}.requested`, metadata: { requesterId: user?.id || null } } }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: 'compliance.request.created', resourceType: 'compliance_request', resourceId: request.id, severity: 'medium' });
  return request;
}
export async function createRetentionPolicy({ user, workspace, body = {}, req = null }) {
  const policy = await prisma.retentionPolicy.create({ data: { organizationId: workspace?.organizationId || null, resourceType: body.resourceType || 'audit_events', retentionDays: Math.max(1, Number(body.retentionDays || 365)), action: body.action || 'archive', metadata: body.metadata || {} } });
  await recordAuditEvent({ workspace, user, req, action: 'compliance.retention_policy.created', resourceType: 'retention_policy', resourceId: policy.id });
  return policy;
}
