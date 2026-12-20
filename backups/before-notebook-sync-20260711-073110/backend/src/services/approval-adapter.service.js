import { prisma } from '../db/prisma.js';
import { createApprovalRequest } from './approval.service.js';
import { listPolicies } from './policy.service.js';

function statusError(message, statusCode = 400, code = 'approval_adapter_error', details = {}) { return Object.assign(new Error(message), { statusCode, code, details }); }

export async function getApprovalRequirement({ workspace = null, action, payload = {} }) {
  if (!workspace || workspace.type === 'personal') return { required: false, reason: 'personal_workspace' };
  if (payload.approvalRequired === true || payload.requiresApproval === true) return { required: true, reason: 'payload_requested' };
  const { policies } = await listPolicies({ query: { status: 'active', limit: 200 }, workspace });
  const match = policies.find((policy) => Array.isArray(policy.rules?.approvalRequiredActions) && policy.rules.approvalRequiredActions.includes(action));
  if (match) return { required: true, reason: 'policy', policyId: match.id };
  return { required: false, reason: 'no_matching_policy' };
}

export async function verifyApproval({ user, workspace, action, resourceType, resourceId = null, payload = {}, req = null }) {
  const requirement = await getApprovalRequirement({ workspace, action, payload });
  if (!requirement.required) return { required: false, approved: true };
  if (payload.approvalId) {
    const approval = await prisma.approvalRequest.findFirst({ where: { id: payload.approvalId, organizationId: workspace?.organizationId || null, action, status: 'approved' } });
    if (approval) return { required: true, approved: true, approval };
  }
  const approval = await createApprovalRequest({ user, workspace, req, body: { title: payload.approvalTitle || `${action} approval`, action, resourceType, resourceId, strategy: payload.approvalStrategy || 'sequential', approvers: payload.approvers || [{ role: 'admin' }], metadata: { reason: requirement.reason, policyId: requirement.policyId || null, payloadPreview: payload.preview || null } } });
  throw statusError('Approval required before this action can continue.', 409, 'approval_required', { approvalId: approval.id, action, resourceType, resourceId });
}
