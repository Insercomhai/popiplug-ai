import { prisma } from '../db/prisma.js';
import { listPolicies, evaluatePolicies } from './policy.service.js';
import { listQuotas } from './quota.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

function countRuleHits(rules = {}, sampleActions = []) {
  const blocked = sampleActions.filter((action) => Array.isArray(rules.blockedActions) && rules.blockedActions.includes(action)).length;
  const approvals = sampleActions.filter((action) => Array.isArray(rules.approvalRequiredActions) && rules.approvalRequiredActions.includes(action)).length;
  return { blocked, approvals };
}

export async function runPolicySimulation({ user, workspace, body = {}, req = null }) {
  const scenarioType = String(body.scenarioType || body.type || 'policy');
  const name = String(body.name || `${scenarioType} simulation`).slice(0, 160);
  const sampleActions = Array.isArray(body.sampleActions) && body.sampleActions.length ? body.sampleActions : ['ai.image.generate', 'workflow.execute', 'marketplace.publish', 'billing.credits.purchase', 'developer.api_key.create'];
  const rules = body.rules || body.policy?.rules || {};
  const [policies, quotas] = await Promise.all([listPolicies({ workspace, query: { status: 'active', limit: 200 } }), listQuotas({ workspace })]);
  const hits = countRuleHits(rules, sampleActions);
  const affectedUsers = Number(body.affectedUsers || Math.max(1, sampleActions.length + hits.blocked));
  const affectedOrgs = workspace?.organizationId ? 1 : Number(body.affectedOrgs || 0);
  const estimatedCost = Number(body.estimatedCost || sampleActions.length * Number(body.estimatedCredits || 1));
  const policyEvaluation = evaluatePolicies({ policies: [...(policies.policies || []), { rules, severity: body.severity || 'medium', name }], action: sampleActions[0], payload: body.payload || {} });
  const result = { dryRun: true, scenarioType, affectedUsers, affectedOrganizations: affectedOrgs, estimatedCosts: estimatedCost, blockedActions: hits.blocked + policyEvaluation.violations.length, approvalChanges: hits.approvals, activePolicies: policies.policies?.length || 0, quotaPolicies: quotas.policies?.length || 0, violations: policyEvaluation.violations, sampleActions };
  const simulation = await prisma.policySimulation?.create({ data: { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, createdById: user?.id || null, name, scenarioType, status: 'completed', input: body, result, affectedUsers, affectedOrgs, estimatedCost, blockedActions: result.blockedActions, approvalChanges: result.approvalChanges, completedAt: new Date() } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'policy.simulation.completed', resourceType: 'policy_simulation', resourceId: simulation?.id || null, metadata: result }).catch(() => null);
  return simulation || { id: null, name, scenarioType, status: 'completed', result, createdAt: new Date() };
}

export async function listPolicySimulations({ workspace = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.scenarioType ? { scenarioType: String(query.scenarioType) } : {}) };
  const simulations = await prisma.policySimulation?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
  return { simulations, scenarioTypes: ['quota', 'billing', 'model_restriction', 'organization_limit', 'approval_flow', 'policy'] };
}
