import { prisma } from '../db/prisma.js';
import { enforceBudget } from './billing-governance.service.js';
function statusError(message, statusCode = 400, code = 'billing_validator_error', details = {}) { return Object.assign(new Error(message), { statusCode, code, details }); }
export async function validateBillingForAction({ workspace, action, credits = 0, amountCents = 0, costCenterId = null, payload = {} }) {
  if (!workspace?.organizationId) return { enforced: false, allowed: true };
  const budget = await enforceBudget({ workspace, credits, costCenterId });
  if (!budget.allowed) throw statusError('Organization budget exceeded.', 402, 'budget_exceeded', { action, requestedCredits: credits, remaining: budget.remaining, budgetId: budget.budget?.id || null });
  const allocation = credits || amountCents ? await prisma.billingAllocation?.create({ data: { organizationId: workspace.organizationId, costCenterId, userId: workspace.userId || null, projectId: workspace.projectId || null, category: action, credits: Number(credits || 0), amountCents: Number(amountCents || 0), provider: payload.provider || null, metadata: { source: 'governance_enforcer', target: payload.target || null } } }).catch(() => null) : null;
  return { enforced: true, allowed: true, budget, allocation };
}
