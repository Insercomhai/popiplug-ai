import { prisma } from '../db/prisma.js';
import { createNotification } from './notification.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

const ALERT_TYPES = ['provider_offline', 'worker_offline', 'quota_exceeded', 'budget_exceeded', 'policy_violations', 'approval_backlog', 'storage_limits', 'billing_failures', 'security_events', 'high_api_latency'];
function scope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null }; }

export async function listAlerts({ workspace = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.status ? { status: String(query.status) } : {}) };
  const [rules, events] = await Promise.all([
    prisma.alertRule?.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }).catch(() => []) || [],
    prisma.alertEvent?.findMany({ where, orderBy: { triggeredAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || []
  ]);
  return { rules, events, types: ALERT_TYPES };
}

export async function createAlertRule({ user, workspace, body = {}, req = null }) {
  const type = ALERT_TYPES.includes(body.type) ? body.type : 'policy_violations';
  const rule = await prisma.alertRule?.create({ data: { ...scope(workspace), name: String(body.name || `${type} alert`).slice(0, 160), type, severity: body.severity || 'warning', threshold: body.threshold == null ? null : Number(body.threshold), status: body.status || 'active', channels: body.channels || ['in_app'], conditions: body.conditions || {}, metadata: body.metadata || {}, createdById: user?.id || null } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'alert.rule.created', resourceType: 'alert_rule', resourceId: rule?.id || null, metadata: { alertType: type } }).catch(() => null);
  return rule || { id: null, type, name: body.name || `${type} alert`, status: body.status || 'active' };
}

export async function triggerAlert({ user = null, workspace = null, req = null, type, severity = 'warning', title, message = '', source = 'operations', resourceType = null, resourceId = null, metadata = {} }) {
  const alertType = ALERT_TYPES.includes(type) ? type : 'policy_violations';
  const event = await prisma.alertEvent?.create({ data: { ...scope(workspace), type: alertType, severity, status: 'open', title: String(title || alertType).slice(0, 180), message: String(message || '').slice(0, 1000) || null, source, resourceType, resourceId, metadata } }).catch(() => null);
  await createNotification({ userId: user?.id || null, type: `alert.${alertType}`, title: title || 'Enterprise alert', body: message || alertType, metadata: { alertId: event?.id || null, severity } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: `alert.${alertType}`, severity, resourceType: 'alert_event', resourceId: event?.id || null, metadata }).catch(() => null);
  return event || { id: null, type: alertType, severity, title, message, status: 'open', triggeredAt: new Date() };
}

export async function evaluateAlertRules({ user = null, workspace = null, req = null, metrics = {} } = {}) {
  const { rules } = await listAlerts({ workspace, query: { status: 'active' } });
  const generated = [];
  for (const rule of rules) {
    const threshold = Number(rule.threshold || 0);
    const value = Number(metrics[rule.type] || metrics[rule.conditions?.metric] || 0);
    if (threshold > 0 && value >= threshold) generated.push(await triggerAlert({ user, workspace, req, type: rule.type, severity: rule.severity, title: rule.name, message: `${rule.type} reached ${value}`, resourceType: 'alert_rule', resourceId: rule.id, metadata: { threshold, value } }));
  }
  return { generated, evaluated: rules.length };
}
