import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_ROLES, roleHasPermission } from '../src/services/admin.service.js';

test('admin roles include required enterprise roles', () => {
  const codes = ADMIN_ROLES.map((role) => role.code);
  assert.deepEqual(codes, ['owner', 'super_admin', 'admin', 'moderator', 'support', 'finance', 'developer']);
});

test('admin wildcard permission grants all actions', () => {
  assert.equal(roleHasPermission(['*'], 'settings.update'), true);
  assert.equal(roleHasPermission(['users.*'], 'users.ban'), true);
  assert.equal(roleHasPermission(['payments.read'], 'credits.adjust'), false);
});

test('finance role cannot moderate marketplace', () => {
  const finance = ADMIN_ROLES.find((role) => role.code === 'finance');
  assert.equal(roleHasPermission(finance.permissions, 'credits.adjust'), true);
  assert.equal(roleHasPermission(finance.permissions, 'marketplace.moderate'), false);
});

test('moderator role cannot adjust credits', () => {
  const moderator = ADMIN_ROLES.find((role) => role.code === 'moderator');
  assert.equal(roleHasPermission(moderator.permissions, 'reports.resolve'), true);
  assert.equal(roleHasPermission(moderator.permissions, 'credits.adjust'), false);
});
