import { prisma } from '../db/prisma.js';

export const WORKFLOW_ACCESS = ['read', 'comment', 'write', 'owner'];
export const WORKFLOW_ROLES = ['viewer', 'editor', 'owner'];

function statusError(message, statusCode = 400, code = 'workflow_permission_error') {
  return Object.assign(new Error(message), { statusCode, code });
}

export function canAccess(permissionLevel = 'read', required = 'read') {
  return WORKFLOW_ACCESS.indexOf(permissionLevel) >= WORKFLOW_ACCESS.indexOf(required);
}

export function normalizeAccessLevel(value = 'read') {
  const normalized = String(value || 'read').toLowerCase();
  if (!WORKFLOW_ACCESS.includes(normalized)) throw statusError('Invalid workflow access level.', 400, 'invalid_workflow_access');
  return normalized;
}

export function normalizeRole(value = 'viewer') {
  const normalized = String(value || 'viewer').toLowerCase();
  if (!WORKFLOW_ROLES.includes(normalized)) throw statusError('Invalid workflow role.', 400, 'invalid_workflow_role');
  return normalized;
}

export async function getWorkflowAccess(workflow, user) {
  if (!workflow) return 'none';
  if (user?.id && workflow.ownerId === user.id) return 'owner';
  if (workflow.visibility === 'public') return 'read';
  if (!user?.id) return 'none';

  const permission = await prisma.workflowPermission.findFirst({
    where: {
      workflowId: workflow.id,
      AND: [
        { OR: [{ userId: user.id }, { email: String(user.email || '').toLowerCase() }] },
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }
      ]
    },
    orderBy: { updatedAt: 'desc' }
  }).catch(() => null);
  return permission?.accessLevel || 'none';
}

export async function assertWorkflowAccess(workflow, user, required = 'read') {
  const level = await getWorkflowAccess(workflow, user);
  if (!canAccess(level, required)) {
    throw statusError('Workflow access denied.', level === 'none' ? 404 : 403, 'workflow_forbidden');
  }
  return level;
}

export async function listWorkflowPermissions({ workflow, user }) {
  await assertWorkflowAccess(workflow, user, 'owner');
  return prisma.workflowPermission.findMany({ where: { workflowId: workflow.id }, orderBy: { createdAt: 'desc' } });
}

export async function upsertWorkflowPermission({ workflow, actor, userId = null, email = null, role = 'viewer', accessLevel = 'read', expiresAt = null }) {
  await assertWorkflowAccess(workflow, actor, 'owner');
  const data = {
    workflowId: workflow.id,
    userId: userId || null,
    email: email ? String(email).trim().toLowerCase() : null,
    role: normalizeRole(role),
    accessLevel: normalizeAccessLevel(accessLevel),
    createdById: actor?.id || null,
    expiresAt: expiresAt ? new Date(expiresAt) : null
  };
  if (!data.userId && !data.email) throw statusError('Permission requires userId or email.', 400, 'workflow_permission_target_required');

  if (data.userId) {
    return prisma.workflowPermission.upsert({
      where: { workflowId_userId: { workflowId: workflow.id, userId: data.userId } },
      update: data,
      create: data
    });
  }

  const existing = await prisma.workflowPermission.findFirst({ where: { workflowId: workflow.id, email: data.email } });
  if (existing) return prisma.workflowPermission.update({ where: { id: existing.id }, data });
  return prisma.workflowPermission.create({ data });
}

export async function removeWorkflowPermission({ workflow, actor, permissionId }) {
  await assertWorkflowAccess(workflow, actor, 'owner');
  return prisma.workflowPermission.deleteMany({ where: { id: permissionId, workflowId: workflow.id } });
}


