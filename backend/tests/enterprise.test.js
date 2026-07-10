import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { canRole, hasPermission, normalizeRole, permissionsForRole } from '../src/services/permission.service.js';
import { slugifyOrganization } from '../src/services/organization.service.js';

test('enterprise RBAC roles expose granular permissions', () => {
  assert.equal(normalizeRole('Owner'), 'owner');
  assert.equal(hasPermission(['assets.*'], 'assets.write'), true);
  assert.equal(canRole('viewer', 'billing.write'), false);
  assert.equal(canRole('admin', 'api_keys.create'), true);
  assert.equal(permissionsForRole('manager').includes('members.invite'), true);
});

test('organization slugging is deterministic and safe', () => {
  assert.equal(slugifyOrganization('Acme Agency, Inc.'), 'acme-agency-inc');
});

test('enterprise database models and project extensions are present', () => {
  const schema = fs.readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
  for (const token of ['model Organization', 'model OrganizationMember', 'model OrganizationInvitation', 'model OrganizationApiKey', 'model Team', 'model TeamMember', 'model ProjectMember', 'model ProjectPermission', 'model WorkspaceActivity', 'organizationId String?', 'teamId         String?']) {
    assert.equal(schema.includes(token), true, `${token} missing`);
  }
});

test('enterprise APIs are mounted and routes exist', () => {
  const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  for (const token of ['/api/organizations', '/api/workspaces', '/api/teams', '/api/invitations', '/api/projects']) assert.equal(server.includes(token), true, `${token} missing`);
  const orgRoutes = fs.readFileSync(new URL('../src/routes/organizations.js', import.meta.url), 'utf8');
  for (const token of ["router.get('/',", "router.post('/',", "router.put('/:id'", "router.delete('/:id'", "api-keys", "invitations"]) assert.equal(orgRoutes.includes(token), true, `${token} missing`);
  const workspaceRoutes = fs.readFileSync(new URL('../src/routes/workspaces.js', import.meta.url), 'utf8');
  assert.equal(workspaceRoutes.includes("/switch"), true);
});

test('enterprise services integrate platform collaboration layer', () => {
  const org = fs.readFileSync(new URL('../src/services/organization.service.js', import.meta.url), 'utf8');
  for (const token of ['trackAnalyticsEvent', 'createNotification', 'organizationApiKey', 'logWorkspaceActivity', 'expiresAt']) assert.equal(org.includes(token), true, `${token} missing`);
  const project = fs.readFileSync(new URL('../src/services/project.service.js', import.meta.url), 'utf8');
  for (const token of ['organizationMember', 'projectMember', 'logWorkspaceActivity']) assert.equal(project.includes(token), true, `${token} missing`);
  const workspace = fs.readFileSync(new URL('../src/services/workspace.service.js', import.meta.url), 'utf8');
  assert.equal(workspace.includes('workspace.switched'), true);
});