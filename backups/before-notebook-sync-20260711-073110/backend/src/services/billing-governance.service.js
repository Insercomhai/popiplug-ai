import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';
function statusError(message, statusCode = 400, code = 'billing_governance_error') { return Object.assign(new Error(message), { statusCode, code }); }
export async function getEnterpriseBilling({ workspace }) {
  const organizationId = workspace?.organizationId;
  if (!organizationId) return { wallet: null, budgets: [], costCenters: [], allocations: [], reports: [] };
  const [wallet, budgets, costCenters, allocations] = await Promise.all([
    prisma.organizationWallet?.upsert({ where: { organizationId }, update: {}, create: { organizationId } }).catch(() => null),
    prisma.organizationBudget?.findMany({ where: { organizationId }, orderBy: { updatedAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.costCenter?.findMany({ where: { organizationId, deletedAt: null }, orderBy: { name: 'asc' }, take: 100 }).catch(() => []),
    prisma.billingAllocation?.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => [])
  ]);
  return { wallet, budgets, costCenters, allocations, breakdowns: ['ai', 'storage', 'provider', 'department'], reports: ['monthly', 'invoice_export'] };
}
export async function createCostCenter({ user, workspace, body = {}, req = null }) {
  if (!workspace?.organizationId) throw statusError('Organization workspace required.', 400, 'organization_required');
  const code = String(body.code || body.name || '').trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '-').slice(0, 40);
  const item = await prisma.costCenter.create({ data: { organizationId: workspace.organizationId, departmentId: body.departmentId || null, name: String(body.name || code), code, ownerId: body.ownerId || user?.id || null, monthlyBudget: Math.max(0, Number(body.monthlyBudget || 0)), metadata: body.metadata || {} } });
  await recordAuditEvent({ workspace, user, req, action: 'billing.cost_center.created', resourceType: 'cost_center', resourceId: item.id });
  return item;
}
export async function createBudget({ user, workspace, body = {}, req = null }) {
  if (!workspace?.organizationId) throw statusError('Organization workspace required.', 400, 'organization_required');
  const budget = await prisma.organizationBudget.create({ data: { organizationId: workspace.organizationId, costCenterId: body.costCenterId || null, name: body.name || 'Department budget', period: body.period || 'monthly', amountCredits: Math.max(0, Number(body.amountCredits || 0)), alertThreshold: Math.min(100, Math.max(1, Number(body.alertThreshold || 80))), metadata: body.metadata || {} } });
  await recordAuditEvent({ workspace, user, req, action: 'billing.budget.created', resourceType: 'organization_budget', resourceId: budget.id, billingEvent: 'budget_created' });
  return budget;
}
export async function enforceBudget({ workspace, credits = 0, costCenterId = null }) {
  if (!workspace?.organizationId) return { allowed: true };
  const budget = await prisma.organizationBudget?.findFirst({ where: { organizationId: workspace.organizationId, costCenterId, status: 'active' }, orderBy: { updatedAt: 'desc' } }).catch(() => null);
  if (!budget) return { allowed: true };
  const allowed = Number(budget.spentCredits || 0) + Number(credits || 0) <= Number(budget.amountCredits || 0);
  return { allowed, budget, requested: credits, remaining: Math.max(0, Number(budget.amountCredits || 0) - Number(budget.spentCredits || 0)) };
}
