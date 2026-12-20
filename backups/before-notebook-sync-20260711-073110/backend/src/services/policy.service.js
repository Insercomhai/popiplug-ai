import { prisma } from '../db/prisma.js';
import { recordAuditEvent } from './audit.service.js';

const POLICY_KEYS = new Set(['allowedModels', 'allowedProviders', 'maxPromptLength', 'maxImageResolution', 'maxVideoDuration', 'maxAudioDuration', 'allowedFileTypes', 'allowedStorage', 'allowedWorkflowNodes', 'marketplacePublishing', 'communityPublishing', 'apiAccess', 'webhookAccess', 'billingLimit', 'creditUsage', 'teamRestrictions', 'projectRestrictions', 'approvalRequiredActions', 'autoApproveBelowCredits']);
function statusError(message, statusCode = 400, code = 'policy_error') { return Object.assign(new Error(message), { statusCode, code }); }
function scopeWhere(workspace = null) { return { OR: [{ organizationId: workspace?.organizationId || null }, { workspaceId: workspace?.id || null }, { teamId: workspace?.teamId || null }, { projectId: workspace?.projectId || null }, { targetType: 'platform' }] }; }
function normalizeRules(rules = {}) { return Object.fromEntries(Object.entries(rules || {}).filter(([key]) => POLICY_KEYS.has(key))); }

export async function listPolicies({ query = {}, workspace = null }) {
  const where = { deletedAt: null, ...(query.status ? { status: String(query.status) } : {}), ...(query.category ? { category: String(query.category) } : {}) };
  if (workspace) Object.assign(where, scopeWhere(workspace));
  const policies = await prisma.governancePolicy?.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []);
  return { policies, supportedRules: [...POLICY_KEYS] };
}

export async function createPolicy({ user, workspace, body = {}, req = null }) {
  const name = String(body.name || '').trim();
  if (!name) throw statusError('Policy name is required.', 400, 'policy_name_required');
  const policy = await prisma.governancePolicy.create({ data: { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, userId: body.userId || null, name, description: body.description || null, targetType: body.targetType || workspace?.type || 'organization', category: body.category || 'general', status: body.status || 'active', severity: body.severity || 'medium', rules: normalizeRules(body.rules || {}), metadata: body.metadata || {}, createdById: user?.id || null } });
  await recordAuditEvent({ workspace, user, req, action: 'policy.created', resourceType: 'governance_policy', resourceId: policy.id, severity: policy.severity, metadata: { category: policy.category } });
  return policy;
}

export async function updatePolicy({ id, user, workspace, body = {}, req = null }) {
  const existing = await prisma.governancePolicy.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) throw statusError('Policy not found.', 404, 'policy_not_found');
  if (workspace?.organizationId && existing.organizationId && existing.organizationId !== workspace.organizationId) throw statusError('Policy outside active workspace.', 403, 'workspace_scope_mismatch');
  const policy = await prisma.governancePolicy.update({ where: { id }, data: { name: body.name ?? existing.name, description: body.description ?? existing.description, category: body.category ?? existing.category, status: body.status ?? existing.status, severity: body.severity ?? existing.severity, rules: body.rules ? normalizeRules(body.rules) : existing.rules, metadata: body.metadata ?? existing.metadata } });
  await recordAuditEvent({ workspace, user, req, action: 'policy.updated', resourceType: 'governance_policy', resourceId: id, severity: policy.severity });
  return policy;
}

export async function deletePolicy({ id, user, workspace, req = null }) {
  const policy = await prisma.governancePolicy.update({ where: { id }, data: { deletedAt: new Date(), status: 'deleted' } });
  await recordAuditEvent({ workspace, user, req, action: 'policy.deleted', resourceType: 'governance_policy', resourceId: id, severity: 'medium' });
  return policy;
}

export async function evaluatePolicies({ workspace = null, action = 'general', payload = {} }) {
  const { policies } = await listPolicies({ query: { status: 'active', limit: 200 }, workspace });
  const violations = [];
  for (const policy of policies) {
    const rules = policy.rules || {};
    if (rules.maxPromptLength && payload.prompt && String(payload.prompt).length > Number(rules.maxPromptLength)) violations.push({ policyId: policy.id, rule: 'maxPromptLength', effect: 'deny' });
    if (rules.allowedModels && payload.model && !rules.allowedModels.includes(payload.model)) violations.push({ policyId: policy.id, rule: 'allowedModels', effect: 'deny' });
    if (rules.allowedProviders && payload.provider && !rules.allowedProviders.includes(payload.provider)) violations.push({ policyId: policy.id, rule: 'allowedProviders', effect: 'deny' });
    if (rules.allowedWorkflowNodes && payload.nodeType && !rules.allowedWorkflowNodes.includes(payload.nodeType)) violations.push({ policyId: policy.id, rule: 'allowedWorkflowNodes', effect: 'deny' });
    if (rules.marketplacePublishing === false && action === 'marketplace.publish') violations.push({ policyId: policy.id, rule: 'marketplacePublishing', effect: 'deny' });
    if (rules.communityPublishing === false && action === 'community.publish') violations.push({ policyId: policy.id, rule: 'communityPublishing', effect: 'deny' });
    if (rules.billingLimit && Number(payload.credits || payload.cost || 0) > Number(rules.billingLimit)) violations.push({ policyId: policy.id, rule: 'billingLimit', effect: 'deny' });
    if (rules.creditUsage && Number(payload.credits || payload.cost || 0) > Number(rules.creditUsage)) violations.push({ policyId: policy.id, rule: 'creditUsage', effect: 'deny' });
  }
  return { allowed: violations.length === 0, violations, evaluated: policies.length };
}

export function assertPolicyAllowed(result) { if (!result.allowed) throw statusError('Action blocked by governance policy.', 403, 'policy_violation'); return true; }

