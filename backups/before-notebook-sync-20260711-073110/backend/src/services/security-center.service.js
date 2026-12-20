import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';
export async function getSecurityCenter({ workspace }) {
  const organizationId = workspace?.organizationId || null;
  const [policies, trustedDevices, sessions, apiKeys, securityLogs] = await Promise.all([
    prisma.securityPolicy?.findMany({ where: { organizationId }, orderBy: { updatedAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.trustedDevice?.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.organizationSession?.findMany({ where: organizationId ? { organizationId } : {}, orderBy: { startedAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.organizationApiKey?.findMany({ where: organizationId ? { organizationId } : {}, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.securityLog?.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => [])
  ]);
  return { policies, trustedDevices, sessions, apiKeys, securityLogs, controls: ['mfa_enforcement', 'password_policy', 'ip_allow_list', 'ip_deny_list', 'secret_rotation', 'login_risk_detection'] };
}
export async function createSecurityPolicy({ user, workspace, body = {}, req = null }) {
  const policy = await prisma.securityPolicy.create({ data: { organizationId: workspace?.organizationId || null, name: body.name || 'Security policy', policyType: body.policyType || 'general', status: body.status || 'active', rules: body.rules || {}, metadata: body.metadata || {} } });
  await recordAuditEvent({ workspace, user, req, action: 'security.policy.created', resourceType: 'security_policy', resourceId: policy.id, severity: 'high' });
  return policy;
}
export async function trustDevice({ user, workspace, body = {}, req = null }) {
  const fingerprint = String(body.fingerprint || '').trim();
  const device = await prisma.trustedDevice.upsert({ where: { userId_fingerprint: { userId: body.userId || user?.id, fingerprint } }, update: { status: 'trusted', lastSeenAt: new Date() }, create: { organizationId: workspace?.organizationId || null, userId: body.userId || user?.id, fingerprint, label: body.label || null, ipAddress: req?.ip || body.ipAddress || null, userAgent: req?.headers?.['user-agent'] || body.userAgent || null, expiresAt: body.expiresAt ? new Date(body.expiresAt) : null } });
  await recordAuditEvent({ workspace, user, req, action: 'security.device.trusted', resourceType: 'trusted_device', resourceId: device.id, severity: 'medium' });
  return device;
}
