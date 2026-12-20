import { prisma } from '../db/prisma.js';
import { getObservabilityDashboard } from './observability.service.js';
import { listAlerts, triggerAlert } from './alert-engine.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

const ALERT_METRICS = ['provider_offline', 'worker_offline', 'queue_backlog', 'high_queue_latency', 'ai_failure_rate', 'high_api_latency', 'quota_exceeded', 'budget_exceeded', 'storage_threshold', 'billing_failure', 'approval_backlog', 'suspicious_security_activity', 'compliance_deadline'];

function metricValue(type, snapshot) {
  if (type === 'provider_offline') return snapshot.providers?.filter((p) => ['disabled', 'degraded', 'error'].includes(p.status)).length || 0;
  if (type === 'worker_offline') return snapshot.workers?.status === 'error' ? 1 : 0;
  if (type === 'queue_backlog') return Number(snapshot.queues?.length || snapshot.queues?.waiting || 0);
  if (type === 'high_queue_latency') return Number(snapshot.ai?.averageQueueTime || 0);
  if (type === 'ai_failure_rate') return Number(snapshot.ai?.failureRate || 0);
  if (type === 'high_api_latency') return Number(snapshot.performance?.apiResponseTime || 0);
  if (type === 'approval_backlog') return snapshot.alerts?.filter?.((a) => a.type === 'approval_backlog' && a.status === 'open').length || 0;
  return 0;
}

async function recentDuplicate({ workspace, type, cooldownMinutes = 30 }) {
  const since = new Date(Date.now() - cooldownMinutes * 60000);
  return prisma.alertEvent?.findFirst({ where: { organizationId: workspace?.organizationId || null, type, status: 'open', triggeredAt: { gte: since } } }).catch(() => null);
}

export async function evaluateOperationalAlerts({ user = null, workspace = null, req = null } = {}) {
  const snapshot = await getObservabilityDashboard({ workspace });
  const { rules } = await listAlerts({ workspace, query: { status: 'active' } });
  const generated = [];
  for (const rule of rules) {
    const type = ALERT_METRICS.includes(rule.type) ? rule.type : rule.type === 'policy_violations' ? 'policy_violations' : null;
    if (!type) continue;
    const value = metricValue(type, snapshot);
    const threshold = Number(rule.threshold ?? 1);
    const cooldown = Number(rule.conditions?.cooldownMinutes || 30);
    if (value >= threshold && !await recentDuplicate({ workspace, type: rule.type, cooldownMinutes: cooldown })) {
      generated.push(await triggerAlert({ user, workspace, req, type: rule.type, severity: rule.severity, title: rule.name, message: `${rule.type} threshold reached`, source: 'alert_evaluator', resourceType: 'alert_rule', resourceId: rule.id, metadata: { value, threshold, cooldown } }));
    }
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'alerts.evaluated', metadata: { evaluated: rules.length, generated: generated.length } }).catch(() => null);
  return { generated, evaluated: rules.length, metrics: ALERT_METRICS };
}

export async function acknowledgeAlert({ id, user, workspace, body = {}, req = null }) {
  const alert = await prisma.alertEvent?.findUnique({ where: { id } }).catch(() => null);
  if (!alert || (workspace?.organizationId && alert.organizationId !== workspace.organizationId)) throw Object.assign(new Error('Alert not found.'), { statusCode: 404, code: 'alert_not_found' });
  const ack = await prisma.alertAcknowledgement?.create({ data: { alertId: id, organizationId: alert.organizationId || workspace?.organizationId || null, userId: user?.id || null, status: 'acknowledged', comment: body.comment || null } }).catch(() => null);
  const updated = await prisma.alertEvent?.update({ where: { id }, data: { status: 'acknowledged' } }).catch(() => alert);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'alert.acknowledged', resourceType: 'alert_event', resourceId: id }).catch(() => null);
  return { alert: updated, acknowledgement: ack };
}

export async function resolveAlert({ id, user, workspace, body = {}, req = null }) {
  const alert = await prisma.alertEvent?.findUnique({ where: { id } }).catch(() => null);
  if (!alert || (workspace?.organizationId && alert.organizationId !== workspace.organizationId)) throw Object.assign(new Error('Alert not found.'), { statusCode: 404, code: 'alert_not_found' });
  const updated = await prisma.alertEvent?.update({ where: { id }, data: { status: 'resolved', resolvedAt: new Date(), metadata: { ...(alert.metadata || {}), resolution: body.resolution || null } } }).catch(() => alert);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'alert.resolved', resourceType: 'alert_event', resourceId: id }).catch(() => null);
  return { alert: updated };
}
