import { prisma } from '../db/prisma.js';
import { createNotification } from './notification.service.js';
import { recordAuditEvent } from './audit.service.js';

const STATES = ['draft', 'pending', 'approved', 'rejected', 'cancelled', 'expired'];
function statusError(message, statusCode = 400, code = 'approval_error') { return Object.assign(new Error(message), { statusCode, code }); }
function normalizeStatus(status = 'pending') { const value = String(status || 'pending'); if (!STATES.includes(value)) throw statusError('Invalid approval state.', 400, 'invalid_approval_state'); return value; }

export async function createApprovalRequest({ user, workspace, body = {}, req = null }) {
  const title = String(body.title || `${body.action || 'Approval'} request`).trim();
  const approvers = Array.isArray(body.approvers) && body.approvers.length ? body.approvers : [{ role: 'admin' }];
  const approval = await prisma.$transaction(async (tx) => {
    const request = await tx.approvalRequest.create({ data: { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, requesterId: user?.id || null, resourceType: body.resourceType || 'general', resourceId: body.resourceId || null, action: body.action || 'review', title, status: normalizeStatus(body.status || 'pending'), strategy: body.strategy || 'sequential', requiredCount: Math.max(1, Number(body.requiredCount || 1)), expiresAt: body.expiresAt ? new Date(body.expiresAt) : new Date(Date.now() + 7 * 86400000), metadata: body.metadata || {} } });
    await Promise.all(approvers.map((approver, index) => tx.approvalStep.create({ data: { approvalId: request.id, stepOrder: Number(approver.stepOrder || index + 1), mode: approver.mode || body.strategy || 'sequential', approverUserId: approver.userId || null, approverRole: approver.role || null, metadata: approver.metadata || {} } })));
    return request;
  });
  await recordAuditEvent({ workspace, user, req, action: 'approval.created', resourceType: 'approval_request', resourceId: approval.id, metadata: { approvalAction: approval.action } });
  return approval;
}

export async function listApprovals({ query = {}, workspace = null }) {
  const where = { ...(query.status ? { status: String(query.status) } : {}), ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}) };
  const approvals = await prisma.approvalRequest?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []);
  return { approvals, states: STATES };
}

async function decideApproval({ id, user, workspace, decision, body = {}, req = null }) {
  const approval = await prisma.approvalRequest.findUnique({ where: { id } });
  if (!approval) throw statusError('Approval not found.', 404, 'approval_not_found');
  if (approval.status !== 'pending') throw statusError('Approval is not pending.', 409, 'approval_not_pending');
  if (approval.expiresAt && approval.expiresAt < new Date()) {
    const expired = await prisma.approvalRequest.update({ where: { id }, data: { status: 'expired' } });
    throw Object.assign(new Error('Approval expired.'), { statusCode: 410, code: 'approval_expired', approval: expired });
  }
  const status = decision === 'approve' ? 'approved' : 'rejected';
  const updated = await prisma.$transaction(async (tx) => {
    await tx.approvalStep.updateMany({ where: { approvalId: id, status: 'pending' }, data: { status, decidedById: user?.id || null, decidedAt: new Date() } });
    if (body.comment) await tx.approvalComment.create({ data: { approvalId: id, userId: user?.id || null, body: String(body.comment).slice(0, 2000), metadata: { decision } } });
    return tx.approvalRequest.update({ where: { id }, data: { status, decidedAt: new Date(), metadata: { ...(approval.metadata || {}), decisionReason: body.reason || null } } });
  });
  await createNotification({ userId: approval.requesterId, type: `approval.${status}`, title: `Approval ${status}`, body: updated.title, metadata: { approvalId: id } }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: `approval.${status}`, resourceType: 'approval_request', resourceId: id, severity: status === 'rejected' ? 'medium' : 'info' });
  return updated;
}

export function approveApproval(args) { return decideApproval({ ...args, decision: 'approve' }); }
export function rejectApproval(args) { return decideApproval({ ...args, decision: 'reject' }); }
