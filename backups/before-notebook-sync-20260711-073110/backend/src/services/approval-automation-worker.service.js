import { prisma } from '../db/prisma.js';
import { approveApproval, rejectApproval } from './approval.service.js';
import { createNotification } from './notification.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

function dueWhere(workspace = null) { return { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), status: 'scheduled', scheduledAt: { lte: new Date() } }; }

export async function scheduleApprovalAutomationJobs({ approval, workspace = null, reminderMinutes = 60, escalationMinutes = 240 }) {
  const reminder = await prisma.approvalReminderJob?.create({ data: { approvalId: approval.id, organizationId: approval.organizationId || workspace?.organizationId || null, userId: approval.requesterId || null, scheduledAt: new Date(Date.now() + reminderMinutes * 60000), metadata: { action: approval.action } } }).catch(() => null);
  const escalation = await prisma.approvalEscalationJob?.create({ data: { approvalId: approval.id, organizationId: approval.organizationId || workspace?.organizationId || null, scheduledAt: new Date(Date.now() + escalationMinutes * 60000), metadata: { action: approval.action } } }).catch(() => null);
  return { reminder, escalation };
}

export async function runApprovalReminderWorker({ user = null, workspace = null, req = null } = {}) {
  const jobs = await prisma.approvalReminderJob?.findMany({ where: dueWhere(workspace), take: 100, orderBy: { scheduledAt: 'asc' } }).catch(() => []) || [];
  const sent = [];
  for (const job of jobs) {
    const approval = await prisma.approvalRequest?.findUnique({ where: { id: job.approvalId } }).catch(() => null);
    if (!approval || approval.status !== 'pending') { await prisma.approvalReminderJob?.update({ where: { id: job.id }, data: { status: 'skipped', sentAt: new Date() } }).catch(() => null); continue; }
    await createNotification({ userId: approval.requesterId, type: 'approval.reminder', title: 'Approval reminder', body: approval.title, metadata: { approvalId: approval.id } }).catch(() => null);
    await prisma.approvalReminderJob?.update({ where: { id: job.id }, data: { status: 'sent', sentAt: new Date() } }).catch(() => null);
    sent.push(job.id);
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'approval.reminders.sent', metadata: { sent: sent.length } }).catch(() => null);
  return { sent, processed: jobs.length };
}

export async function runApprovalEscalationWorker({ user = null, workspace = null, req = null } = {}) {
  const jobs = await prisma.approvalEscalationJob?.findMany({ where: dueWhere(workspace), take: 100, orderBy: { scheduledAt: 'asc' } }).catch(() => []) || [];
  const escalated = [];
  for (const job of jobs) {
    const approval = await prisma.approvalRequest?.findUnique({ where: { id: job.approvalId } }).catch(() => null);
    if (!approval || approval.status !== 'pending') { await prisma.approvalEscalationJob?.update({ where: { id: job.id }, data: { status: 'skipped', escalatedAt: new Date() } }).catch(() => null); continue; }
    await prisma.approvalEscalationJob?.update({ where: { id: job.id }, data: { status: 'escalated', escalatedAt: new Date() } }).catch(() => null);
    await createNotification({ userId: approval.requesterId, type: 'approval.escalated', title: 'Approval escalated', body: approval.title, metadata: { approvalId: approval.id } }).catch(() => null);
    escalated.push(job.id);
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'approval.escalations.processed', metadata: { escalated: escalated.length } }).catch(() => null);
  return { escalated, processed: jobs.length };
}

export async function runApprovalExpirationWorker({ user = null, workspace = null, req = null } = {}) {
  const approvals = await prisma.approvalRequest?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), status: 'pending', expiresAt: { lte: new Date() } }, take: 100 }).catch(() => []) || [];
  const expired = [];
  for (const approval of approvals) {
    await prisma.approvalRequest?.update({ where: { id: approval.id }, data: { status: 'expired', decidedAt: new Date(), metadata: { ...(approval.metadata || {}), expiredBy: 'approval_expiration_worker' } } }).catch(() => null);
    expired.push(approval.id);
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'approval.expired', metadata: { expired: expired.length } }).catch(() => null);
  return { expired };
}

export async function runAutomaticApprovalRules({ user = null, workspace = null, req = null } = {}) {
  const rules = await prisma.approvalAutomationRule?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), status: 'active' }, take: 100 }).catch(() => []) || [];
  const approvals = await prisma.approvalRequest?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), status: 'pending' }, take: 100 }).catch(() => []) || [];
  const decisions = [];
  for (const approval of approvals) {
    const rule = rules.find((item) => item.action === '*' || item.action === approval.action);
    if (!rule) continue;
    if (rule.strategy === 'automatic_reject') { await rejectApproval({ id: approval.id, user, workspace, body: { comment: 'Rejected by automation rule.' }, req }).catch(() => null); decisions.push({ approvalId: approval.id, decision: 'rejected' }); }
    if (['automatic', 'automatic_approve'].includes(rule.strategy)) { await approveApproval({ id: approval.id, user, workspace, body: { comment: 'Approved by automation rule.' }, req }).catch(() => null); decisions.push({ approvalId: approval.id, decision: 'approved' }); }
  }
  return { decisions };
}
