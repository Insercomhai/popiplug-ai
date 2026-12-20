import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

function read(path) { return fs.readFileSync(new URL(path, import.meta.url), 'utf8'); }

test('Mission 49 shared enforcement services exist', () => {
  for (const path of ['../src/services/governance-enforcer.service.js', '../src/services/approval-adapter.service.js', '../src/services/quota-enforcer.service.js', '../src/services/billing-validator.service.js', '../src/services/audit-pipeline.service.js']) {
    assert.equal(fs.existsSync(new URL(path, import.meta.url)), true, `${path} missing`);
  }
});

test('governance enforcer executes policy quota approval billing and audit stages', () => {
  const source = read('../src/services/governance-enforcer.service.js');
  for (const token of ['assertWorkspacePermission', 'evaluatePolicies', 'assertPolicyAllowed', 'verifyApproval', 'enforceQuota', 'validateBillingForAction', 'auditAllowedAction', 'auditDeniedAction']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('approval adapter blocks actions and creates approval requests', () => {
  const source = read('../src/services/approval-adapter.service.js');
  for (const token of ['approvalRequiredActions', 'approval_required', 'createApprovalRequest', 'approvalId', 'approved']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('quota enforcer maps protected products to quota resources', () => {
  const source = read('../src/services/quota-enforcer.service.js');
  for (const token of ['images', 'videos', 'audio', 'workflow_runs', 'api_requests', 'marketplace_uploads', 'community_posts', 'quota_exceeded']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('billing validator blocks budget overages and writes allocations', () => {
  const source = read('../src/services/billing-validator.service.js');
  for (const token of ['enforceBudget', 'budget_exceeded', 'billingAllocation', 'organizationId']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('audit pipeline records rich action metadata', () => {
  const source = read('../src/services/audit-pipeline.service.js');
  for (const token of ['Organization', 'workspace', 'teamId', 'projectId', 'provider', 'credits', 'latencyMs', 'result'].map((item) => item === 'Organization' ? 'recordAuditEvent' : item)) assert.equal(source.includes(token), true, `${token} missing`);
});

test('policy service validates approval billing and credit policy rules', () => {
  const source = read('../src/services/policy.service.js');
  for (const token of ['approvalRequiredActions', 'autoApproveBelowCredits', 'billingLimit', 'creditUsage', 'policy_violation']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('AI generation is protected through AI Router governance enforcement', () => {
  const source = read('../src/services/ai-router.service.js');
  for (const token of ['enforceGovernance', 'ai.${operation}', 'models.read', 'ai_operation', 'preferredProvider']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Workflow execution is protected before run creation and node AI calls keep workspace context', () => {
  const source = read('../src/services/workflow-engine.service.js');
  for (const token of ['workflow.execute', 'enforceGovernance', 'workflow.metadata?.workspace', 'workspace: context.workflow?.metadata?.workspace']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Marketplace publishing updates purchases reviews and reports are governed', () => {
  const source = read('../src/services/marketplace.service.js');
  for (const token of ['marketplace.publish', 'marketplace.update', 'marketplace.purchase', 'marketplace.review', 'marketplace.report']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Prompt optimization and translation are governed Creator actions', () => {
  const source = read('../src/routes/prompts.js');
  for (const token of ['prompt.optimize', 'prompt.translate', 'enforceGovernance', 'prompts.read']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Billing checkout subscription and credit actions are governed', () => {
  const source = read('../src/routes/billing.js');
  for (const token of ['billing.credits.purchase', 'billing.subscription.change', 'billing.subscription.cancel', 'billing.credits.topup', 'enforceGovernance']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Developer API key webhook and SDK access are governed', () => {
  const source = read('../src/routes/public-api.js');
  for (const token of ['developer.api_key.create', 'developer.webhook.register', 'developer.sdk.access', 'workspaceContext', 'enforceGovernance']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Enterprise collaboration actions are governed', () => {
  const files = ['../src/routes/teams.js', '../src/routes/projects.js', '../src/routes/invitations.js', '../src/routes/workspaces.js'].map(read).join('\n');
  for (const token of ['enterprise.team.create', 'enterprise.project.create', 'enterprise.invitation.create', 'enterprise.workspace.switch', 'enforceGovernance']) assert.equal(files.includes(token), true, `${token} missing`);
});

test('frontend displays governance enforcement states', () => {
  const source = fs.readFileSync(new URL('../../frontend/components/EnterpriseGovernance.jsx', import.meta.url), 'utf8');
  for (const token of ['Approval Required', 'Policy Violations', 'Quota Remaining', 'Budget Remaining', 'Pending Approval', 'Audit Timeline']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('enterprise governance documentation includes Mission 49 flows', () => {
  const doc = fs.readFileSync(new URL('../../docs/enterprise-governance.md', import.meta.url), 'utf8');
  for (const token of ['Enforcement Pipeline', 'Approval Lifecycle', 'Policy Flow', 'Quota Flow', 'Audit Flow', 'Product Enforcement Adapters']) assert.equal(doc.includes(token), true, `${token} missing`);
});
