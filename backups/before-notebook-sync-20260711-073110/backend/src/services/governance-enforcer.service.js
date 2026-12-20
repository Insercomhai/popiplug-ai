import { assertWorkspacePermission } from './organization-enforcement.service.js';
import { evaluatePolicies, assertPolicyAllowed } from './policy.service.js';
import { verifyApproval } from './approval-adapter.service.js';
import { enforceQuota } from './quota-enforcer.service.js';
import { validateBillingForAction } from './billing-validator.service.js';
import { auditAllowedAction, auditDeniedAction } from './audit-pipeline.service.js';

function statusError(message, statusCode = 400, code = 'governance_enforcement_error', details = {}) { return Object.assign(new Error(message), { statusCode, code, details }); }

export async function enforceGovernance({ user, workspace = null, req = null, action, permission = null, targetType = null, targetId = null, payload = {}, quotaAmount = 1, credits = 0, amountCents = 0, costCenterId = null, provider = null, skipApproval = false, skipQuota = false, skipBilling = false }) {
  const startedAt = Date.now();
  if (!action) throw statusError('Governance action is required.', 400, 'governance_action_required');
  try {
    if (permission && workspace) assertWorkspacePermission(workspace, permission);
    const policy = await evaluatePolicies({ workspace, action, payload: { ...payload, provider: provider || payload.provider, model: payload.model } });
    assertPolicyAllowed(policy);
    const approval = skipApproval ? { skipped: true } : await verifyApproval({ user, workspace, action, resourceType: targetType || 'action', resourceId: targetId, payload, req });
    const quota = skipQuota ? { skipped: true } : await enforceQuota({ user, workspace, action, amount: quotaAmount, payload, req });
    const billing = skipBilling ? { skipped: true } : await validateBillingForAction({ workspace, action, credits, amountCents, costCenterId, payload: { ...payload, provider } });
    await auditAllowedAction({ workspace, user, req, action, targetType, targetId, provider, credits, cost: amountCents, latencyMs: Date.now() - startedAt, metadata: { policy, approval, quotaResource: quota.resource || null, billingAllocationId: billing.allocation?.id || null } }).catch(() => null);
    return { allowed: true, policy, approval, quota, billing, latencyMs: Date.now() - startedAt };
  } catch (error) {
    await auditDeniedAction({ workspace, user, req, action, targetType, targetId, provider, credits, cost: amountCents, latencyMs: Date.now() - startedAt, metadata: { code: error.code || null, message: error.message } }).catch(() => null);
    throw error;
  }
}

export function governanceMiddleware(options = {}) {
  return async (req, res, next) => {
    try {
      req.governance = await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: options.action, permission: options.permission, targetType: options.targetType, targetId: options.targetId?.(req) || null, payload: { ...(req.body || {}), ...(options.payload || {}) }, quotaAmount: options.quotaAmount?.(req) || options.quotaAmount || 1, credits: options.credits?.(req) || options.credits || 0, amountCents: options.amountCents?.(req) || options.amountCents || 0, provider: options.provider?.(req) || options.provider || req.body?.provider || null, skipApproval: Boolean(options.skipApproval), skipQuota: Boolean(options.skipQuota), skipBilling: Boolean(options.skipBilling) });
      next();
    } catch (error) {
      res.status(error.statusCode || 403).json({ error: error.code || 'governance_blocked', message: error.message, details: error.details || null });
    }
  };
}
