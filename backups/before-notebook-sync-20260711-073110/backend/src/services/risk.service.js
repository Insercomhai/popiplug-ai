import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';
export async function listRiskEvents({ query = {}, workspace = null }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.status ? { status: String(query.status) } : {}), ...(query.severity ? { severity: String(query.severity) } : {}) };
  const events = await prisma.riskEvent?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []);
  return { events, dashboard: { open: events.filter((event) => event.status === 'open').length, critical: events.filter((event) => event.severity === 'critical').length } };
}
export async function recordRiskEvent({ user, workspace, req = null, eventType, severity = 'medium', riskScore = 0, metadata = {} }) {
  const event = await prisma.riskEvent?.create({ data: { organizationId: workspace?.organizationId || null, userId: user?.id || null, eventType, severity, riskScore: Number(riskScore || 0), ipAddress: req?.ip || null, metadata } }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: 'risk.event.recorded', resourceType: 'risk_event', resourceId: event?.id || null, severity, metadata: { eventType, riskScore } });
  return event;
}
