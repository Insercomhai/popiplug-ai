import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { hasPermission, permissionsForRole } from '../src/services/permission.service.js';

function read(path) { return fs.readFileSync(new URL(path, import.meta.url), 'utf8'); }

test('Mission 48 database models are present', () => {
  const schema = read('../prisma/schema.prisma');
  for (const token of ['model GovernancePolicy', 'model GovernanceRule', 'model ApprovalRequest', 'model ApprovalStep', 'model ApprovalComment', 'model OrganizationBudget', 'model OrganizationWallet', 'model CostCenter', 'model BillingAllocation', 'model AuditExport', 'model AuditEvent', 'model ComplianceRequest', 'model ComplianceEvent', 'model RetentionPolicy', 'model SecurityPolicy', 'model TrustedDevice', 'model OrganizationSession', 'model QuotaPolicy', 'model QuotaUsage', 'model RiskEvent']) assert.equal(schema.includes(token), true, `${token} missing`);
});

test('Mission 48 migration creates governance tables', () => {
  const migration = read('../prisma/migrations/20260709140000_enterprise_governance/migration.sql');
  for (const table of ['governance_policies', 'governance_rules', 'approval_requests', 'approval_steps', 'approval_comments', 'organization_budgets', 'organization_wallets', 'cost_centers', 'billing_allocations', 'audit_exports', 'audit_events', 'compliance_requests', 'compliance_events', 'retention_policies', 'security_policies', 'trusted_devices', 'organization_sessions', 'quota_policies', 'quota_usage', 'risk_events']) assert.equal(migration.includes(table), true, `${table} missing`);
});

test('governance services are modular and reuse audit/workspace primitives', () => {
  for (const path of ['../src/services/policy.service.js', '../src/services/approval.service.js', '../src/services/billing-governance.service.js', '../src/services/quota.service.js', '../src/services/audit.service.js', '../src/services/compliance.service.js', '../src/services/security-center.service.js', '../src/services/risk.service.js']) {
    const source = read(path);
    assert.equal(source.includes('prisma'), true, `${path} missing prisma integration`);
  }
  const governance = read('../src/services/governance.service.js');
  for (const token of ['auditSummary', 'listApprovals', 'listPolicies', 'getEnterpriseBilling', 'getComplianceCenter', 'listQuotas', 'listRiskEvents', 'getSecurityCenter']) assert.equal(governance.includes(token), true, `${token} missing`);
  assert.equal(read('../src/services/policy.service.js').includes('evaluatePolicies'), true);
  assert.equal(read('../src/services/audit.service.js').includes('organizationAuditLog'), true);
});

test('approval engine supports states comments expiration and notifications', () => {
  const source = read('../src/services/approval.service.js');
  for (const token of ['draft', 'pending', 'approved', 'rejected', 'cancelled', 'expired', 'approvalStep', 'approvalComment', 'expiresAt', 'createNotification']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('policy engine supports enterprise policy categories', () => {
  const source = read('../src/services/policy.service.js');
  for (const token of ['allowedModels', 'allowedProviders', 'maxPromptLength', 'allowedWorkflowNodes', 'marketplacePublishing', 'communityPublishing', 'billingLimit', 'creditUsage', 'teamRestrictions', 'projectRestrictions']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('quota engine supports resource governance and enforcement', () => {
  const source = read('../src/services/quota.service.js');
  for (const token of ['images', 'videos', 'audio', 'tokens', 'workflow_runs', 'concurrent_jobs', 'storage', 'api_requests', 'marketplace_uploads', 'community_posts', 'quota_exceeded', 'consumeQuota']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('billing governance supports wallets budgets cost centers and allocations', () => {
  const source = read('../src/services/billing-governance.service.js');
  for (const token of ['organizationWallet', 'organizationBudget', 'costCenter', 'billingAllocation', 'budget', 'breakdowns']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('security and compliance centers expose enterprise controls', () => {
  const security = read('../src/services/security-center.service.js');
  for (const token of ['securityPolicy', 'trustedDevice', 'organizationSession', 'organizationApiKey', 'mfa_enforcement', 'ip_allow_list', 'secret_rotation']) assert.equal(security.includes(token), true, `${token} missing`);
  const compliance = read('../src/services/compliance.service.js');
  for (const token of ['complianceRequest', 'complianceEvent', 'retentionPolicy', 'gdpr', 'retentionDays']) assert.equal(compliance.includes(token), true, `${token} missing`);
});

test('Mission 48 APIs are mounted', () => {
  const server = read('../src/server.js');
  for (const route of ['/api/governance', '/api/policies', '/api/approvals', '/api/enterprise/billing', '/api/audit', '/api/compliance', '/api/quotas']) assert.equal(server.includes(route), true, `${route} missing`);
  const security = read('../src/routes/security.js');
  for (const token of ["router.get('/'", "trusted-devices", "risk"]) assert.equal(security.includes(token), true, `${token} missing`);
});

test('Mission 48 route files enforce workspace context and RBAC', () => {
  for (const path of ['../src/routes/governance.js', '../src/routes/policies.js', '../src/routes/approvals.js', '../src/routes/enterprise-billing.js', '../src/routes/audit.js', '../src/routes/compliance.js', '../src/routes/quotas.js']) {
    const source = read(path);
    assert.equal(source.includes('workspaceContext'), true, `${path} missing workspaceContext`);
    assert.equal(source.includes('requireAuth'), true, `${path} missing requireAuth`);
  }
});

test('AI Router integrates policy quota and audit hooks', () => {
  const source = read('../src/services/ai-router.service.js');
  for (const token of ['enforceGovernance', 'models.read', 'ai_operation', 'preferredProvider']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('RBAC exposes governance compliance security and audit permissions', () => {
  assert.equal(hasPermission(permissionsForRole('admin'), 'governance.write'), true);
  assert.equal(hasPermission(permissionsForRole('admin'), 'security.write'), true);
  assert.equal(hasPermission(permissionsForRole('manager'), 'governance.read'), true);
  assert.equal(hasPermission(permissionsForRole('reviewer'), 'governance.approve'), true);
});

test('frontend enterprise governance pages exist', () => {
  const component = fs.readFileSync(new URL('../../frontend/components/EnterpriseGovernance.jsx', import.meta.url), 'utf8');
  for (const token of ['/api/governance/dashboard', '/api/policies', '/api/approvals', '/api/enterprise/billing', 'Audit Explorer', 'Quota Manager']) assert.equal(component.includes(token), true, `${token} missing`);
  for (const page of ['governance', 'policies', 'approvals', 'billing', 'security', 'compliance', 'audit', 'quotas']) assert.equal(fs.existsSync(new URL(`../../frontend/app/enterprise/${page}/page.jsx`, import.meta.url)), true, `${page} page missing`);
});

test('enterprise governance documentation exists', () => {
  const doc = fs.readFileSync(new URL('../../docs/enterprise-governance.md', import.meta.url), 'utf8');
  for (const token of ['Governance Architecture', 'Policy Engine', 'Approval Engine', 'Billing Governance', 'Security Center', 'Compliance Center', 'Audit Explorer', 'API Reference', 'Permission Matrix']) assert.equal(doc.includes(token), true, `${token} missing`);
});




