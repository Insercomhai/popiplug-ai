import { prisma } from '../db/prisma.js';
import { approveApproval, listApprovals } from './approval.service.js';
import { createNotification } from './notification.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

function scope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null }; }
function matchesConditions(conditions = {}, approval = {}) {
  if (!conditions || typeof conditions !== 'object') return true;
  if (conditions.actions && !conditions.actions.includes(approval.action)) return false;
  if (conditions.maxCredits != null && Number(approval.metadata?.credits || 0) > Number(conditions.maxCredits)) return false;
  if (conditions.resourceTypes && !conditions.resourceTypes.includes(approval.resourceType)) return false;
  return true;
}

export async function listApprovalAutomationRules({ workspace = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.status ? { status: String(query.status) } : {}) };
  const rules = await prisma.approvalAutomationRule?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
  const notifications = await prisma.approvalNotification?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}) }, orderBy: { createdAt: 'desc' }, take: 50 }).catch(() => []) || [];
  return { rules, notifications, capabilities: ['automatic approvals', 'conditional approvals', 'rule-based approvals', 'approval reminders', 'approval escalation', 'approval timeout', 'delegated approvers', 'vacation mode', 'bulk approval'] };
}

export async function createApprovalAutomationRule({ user, workspace, body = {}, req = null }) {
  const rule = await prisma.approvalAutomationRule?.create({ data: { ...scope(workspace), name: String(body.name || 'Approval automation rule').slice(0, 160), action: String(body.action || '*'), strategy: body.strategy || 'conditional', status: body.status || 'active', conditions: body.conditions || {}, approvers: body.approvers || [], escalation: body.escalation || {}, reminder: body.reminder || {}, timeoutMinutes: Math.max(1, Number(body.timeoutMinutes || 1440)), delegatedToId: body.delegatedToId || null, vacationMode: Boolean(body.vacationMode || false), metadata: body.metadata || {}, createdById: user?.id || null } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'approval.automation.rule.created', resourceType: 'approval_automation_rule', resourceId: rule?.id || null, metadata: { action: body.action } }).catch(() => null);
  return rule || { id: null, name: body.name || 'Approval automation rule', action: body.action || '*', status: body.status || 'active' };
}

export async function runApprovalAutomation({ user, workspace, req = null, bulk = false } = {}) {
  const [{ rules }, { approvals }] = await Promise.all([listApprovalAutomationRules({ workspace, query: { status: 'active' } }), listApprovals({ workspace, query: { status: 'pending', limit: bulk ? 100 : 25 } })]);
  const now = Date.now();
  const decisions = [];
  for (const approval of approvals || []) {
    const rule = rules.find((item) => (item.action === '*' || item.action === approval.action) && matchesConditions(item.conditions || {}, approval));
    if (!rule) continue;
    const ageMinutes = Math.floor((now - new Date(approval.createdAt).getTime()) / 60000);
    const shouldAutoApprove = ['automatic', 'conditional'].includes(rule.strategy) && matchesConditions(rule.conditions || {}, approval);
    const timedOut = ageMinutes >= Number(rule.timeoutMinutes || 1440);
    if (shouldAutoApprove && !rule.vacationMode) {
      const updated = await approveApproval({ id: approval.id, user, workspace, body: { comment: 'Approved by approval automation rule.', reason: rule.name }, req }).catch(() => null);
      if (updated) decisions.push({ approvalId: approval.id, decision: 'approved', ruleId: rule.id });
    } else if (timedOut || rule.vacationMode) {
      const notification = await prisma.approvalNotification?.create({ data: { approvalId: approval.id, organizationId: workspace?.organizationId || null, userId: approval.requesterId || null, type: timedOut ? 'approval.timeout' : 'approval.delegated', channel: 'in_app', status: 'pending', scheduledAt: new Date(), metadata: { ruleId: rule.id, delegatedToId: rule.delegatedToId || null } } }).catch(() => null);
      await createNotification({ userId: approval.requesterId, type: timedOut ? 'approval.timeout' : 'approval.reminder', title: timedOut ? 'Approval timeout' : 'Approval reminder', body: approval.title, metadata: { approvalId: approval.id, ruleId: rule.id } }).catch(() => null);
      decisions.push({ approvalId: approval.id, decision: timedOut ? 'timeout' : 'reminder', ruleId: rule.id, notificationId: notification?.id || null });
    }
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'approval.automation.ran', metadata: { decisions, bulk } }).catch(() => null);
  return { decisions, processed: approvals?.length || 0, bulk };
}
