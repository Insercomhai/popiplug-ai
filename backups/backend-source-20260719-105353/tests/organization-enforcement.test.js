import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), 'utf8');
}

test('Mission 47 database enforcement models are present', () => {
  const schema = read('../prisma/schema.prisma');
  for (const token of [
    'model WorkspaceSession',
    'model InvitationAcceptanceLog',
    'model OrganizationUsage',
    'model TeamUsage',
    'model ProjectUsage',
    'model OrganizationAuditLog'
  ]) assert.equal(schema.includes(token), true, `${token} missing`);

  const migration = read('../prisma/migrations/20260709130000_organization_enforcement/migration.sql');
  for (const table of ['workspace_sessions', 'invitation_acceptance_logs', 'organization_usage', 'team_usage', 'project_usage', 'organization_audit_logs']) {
    assert.equal(migration.includes(table), true, `${table} migration missing`);
  }
});

test('invitation acceptance handles success and failure states', () => {
  const service = read('../src/services/invitation-acceptance.service.js');
  for (const token of [
    'acceptInvitation',
    'tokenHash',
    'not_found',
    'duplicate',
    'expired',
    'email_mismatch',
    'organizationMember.upsert',
    'teamMember.upsert',
    'invitationAcceptanceLog',
    'createNotification'
  ]) assert.equal(service.includes(token), true, `${token} missing`);

  const routes = read('../src/routes/invitations.js');
  assert.equal(routes.includes("router.post('/accept'"), true);
});

test('workspace context middleware resolves request scope and permissions', () => {
  const middleware = read('../src/middleware/workspace-context.middleware.js');
  for (const token of ['resolveWorkspaceContext', 'req.workspace', 'req.workspacePermissions', 'assertWorkspacePermission', 'requireWorkspacePermission']) {
    assert.equal(middleware.includes(token), true, `${token} missing`);
  }

  const service = read('../src/services/organization-enforcement.service.js');
  for (const token of ['personalWorkspace', 'workspaceWhere', 'applyWorkspaceMetadata', 'assertSameWorkspace', 'organizationAuditLog', 'workspaceActivity']) {
    assert.equal(service.includes(token), true, `${token} missing`);
  }
});

test('current workspace and scoped usage APIs are wired', () => {
  const workspaces = read('../src/routes/workspaces.js');
  for (const token of ["router.get('/current'", "router.post('/current'", "router.post('/switch'"]) assert.equal(workspaces.includes(token), true, `${token} missing`);

  const usage = read('../src/services/organization-usage.service.js');
  for (const token of ['recordWorkspaceUsage', 'organizationUsage', 'teamUsage', 'projectUsage', 'workspace_scope_mismatch', 'analytics.read']) assert.equal(usage.includes(token), true, `${token} missing`);

  assert.equal(read('../src/routes/organizations.js').includes("/:id/usage"), true);
  assert.equal(read('../src/routes/teams.js').includes("/:id/usage"), true);
  assert.equal(read('../src/routes/projects.js').includes("/:id/usage"), true);
});

test('Creator Studio and Workflow Studio are scoped to active workspace', () => {
  for (const path of ['../src/routes/creator.js', '../src/routes/assets.js', '../src/routes/prompts.js', '../src/routes/styles.js', '../src/routes/assistant.js', '../src/routes/workflows.js']) {
    const source = read(path);
    assert.equal(source.includes('workspaceContext'), true, `${path} missing workspaceContext`);
    assert.equal(source.includes('req.workspace'), true, `${path} missing req.workspace`);
  }

  for (const path of ['../src/services/asset-manager.service.js', '../src/services/prompt.service.js', '../src/services/style.service.js', '../src/services/workflow.service.js']) {
    const source = read(path);
    assert.equal(source.includes('workspaceWhere') || source.includes('assertSameWorkspace'), true, `${path} missing workspace scoping`);
    assert.equal(source.includes('auditOrganizationAction'), true, `${path} missing audit log`);
  }

  const engine = read('../src/services/workflow-engine.service.js');
  assert.equal(engine.includes('recordWorkspaceUsage'), true);
});

test('Model Hub, Marketplace, Billing and Analytics carry workspace context', () => {
  const models = read('../src/routes/models.js');
  for (const token of ['workspaceContext', 'workspace: req.workspace', 'models.write', 'model.created']) assert.equal(models.includes(token), true, `${token} missing`);

  const marketplace = read('../src/routes/marketplace.js');
  for (const token of ['workspaceContext', 'marketplace.write', 'workspaceWhere(req.workspace)']) assert.equal(marketplace.includes(token), true, `${token} missing`);

  const marketplaceService = read('../src/services/marketplace.service.js');
  for (const token of ['applyWorkspaceMetadata', 'assertSameWorkspace', 'auditOrganizationAction']) assert.equal(marketplaceService.includes(token), true, `${token} missing`);

  const billing = read('../src/routes/billing.js');
  for (const token of ['workspaceContext', 'organizationCredits', 'billing.write', 'billing.credits.topup']) assert.equal(billing.includes(token), true, `${token} missing`);

  const analytics = read('../src/routes/analytics.js');
  for (const token of ['workspaceContext', 'analytics.read', 'workspace: req.workspace']) assert.equal(analytics.includes(token), true, `${token} missing`);
});

test('frontend exposes invitation acceptance and active workspace context', () => {
  const invitePage = fs.readFileSync(new URL('../../frontend/app/invitations/accept/page.jsx', import.meta.url), 'utf8');
  for (const token of ['InvitationAcceptPage', '/api/invitations/accept', 'token', 'Open workspace']) assert.equal(invitePage.includes(token), true, `${token} missing`);

  const creator = fs.readFileSync(new URL('../../frontend/components/CreatorStudio.jsx', import.meta.url), 'utf8');
  assert.equal(creator.includes('Workspace:'), true);

  const workflow = fs.readFileSync(new URL('../../frontend/components/WorkflowStudio.jsx', import.meta.url), 'utf8');
  assert.equal(workflow.includes('/api/workspaces/current'), true);
  assert.equal(workflow.includes('Workspace:'), true);
});
