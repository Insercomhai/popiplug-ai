import { prisma } from '../db/prisma.js';
import { hasPermission, permissionsForRole } from './permission.service.js';

function error(message, statusCode = 403, code = 'workspace_forbidden') { return Object.assign(new Error(message), { statusCode, code }); }
export function personalWorkspace(user) { return { type: 'personal', id: user?.id || null, userId: user?.id || null, permissions: ['*'], scope: { ownerId: user?.id || '__none__' } }; }

export function workspaceMetadata(workspace = {}) {
  return { workspace: { type: workspace.type || 'personal', id: workspace.id || workspace.userId || null, organizationId: workspace.organizationId || null, teamId: workspace.teamId || null, projectId: workspace.projectId || null } };
}

export function workspaceWhere(workspace, { ownerField = 'ownerId' } = {}) {
  if (!workspace || workspace.type === 'personal') return { [ownerField]: workspace?.userId || '__none__', OR: [{ metadata: { path: ['workspace', 'type'], equals: 'personal' } }, { metadata: { path: ['workspace'], equals: null } }, { metadata: { equals: {} } }] };
  const path = workspace.type === 'organization' ? ['workspace', 'organizationId'] : workspace.type === 'team' ? ['workspace', 'teamId'] : ['workspace', 'projectId'];
  const id = workspace.type === 'organization' ? workspace.organizationId : workspace.type === 'team' ? workspace.teamId : workspace.projectId;
  return { metadata: { path, equals: id } };
}

export function applyWorkspaceMetadata(data = {}, workspace = {}) {
  return { ...data, metadata: { ...(data.metadata || {}), ...workspaceMetadata(workspace) } };
}

export function assertWorkspacePermission(workspace, permission) {
  if (!workspace) throw error('Workspace context required.', 403, 'workspace_context_required');
  if (!hasPermission(workspace.permissions || [], permission)) throw error('Workspace permission denied.', 403, 'workspace_permission_denied');
  return true;
}

export async function auditOrganizationAction({ workspace = null, user = null, action, targetType = null, targetId = null, beforeValue = null, afterValue = null, metadata = {} }) {
  const organizationId = workspace?.organizationId || metadata.organizationId || null;
  if (!organizationId) return null;
  await prisma.organizationAuditLog?.create({ data: { organizationId, userId: user?.id || null, action, targetType, targetId, beforeValue, afterValue, metadata } }).catch(() => null);
  return prisma.workspaceActivity?.create({ data: { organizationId, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null, userId: user?.id || null, action, targetType, targetId, metadata } }).catch(() => null);
}

export async function resolveWorkspaceContext(user, requested = null) {
  if (!user?.id) return null;
  const active = requested || user.metadata?.workspace || { type: 'personal', id: user.id };
  const type = String(active.type || 'personal').toLowerCase();
  const id = active.id || user.id;
  if (type === 'personal') return personalWorkspace(user);
  if (type === 'organization') {
    const member = await prisma.organizationMember.findFirst({ where: { organizationId: id, userId: user.id, status: 'active' } });
    if (!member) throw error('Organization workspace unavailable.', 403, 'workspace_forbidden');
    return { type, id, organizationId: id, userId: user.id, role: member.role, permissions: permissionsForRole(member.role, member.permissions || []) };
  }
  if (type === 'team') {
    const teamMember = await prisma.teamMember.findFirst({ where: { teamId: id, userId: user.id, status: 'active' } });
    if (!teamMember) throw error('Team workspace unavailable.', 403, 'workspace_forbidden');
    const team = await prisma.team.findUnique({ where: { id } });
    return { type, id, organizationId: team?.organizationId || null, teamId: id, userId: user.id, role: teamMember.role, permissions: permissionsForRole(teamMember.role) };
  }
  if (type === 'shared' || type === 'project') {
    const projectMember = await prisma.projectMember.findFirst({ where: { projectId: id, userId: user.id, status: 'active' } });
    const project = await prisma.project.findUnique({ where: { id } });
    if (!projectMember && project?.userId !== user.id) throw error('Project workspace unavailable.', 403, 'workspace_forbidden');
    const role = project?.userId === user.id ? 'owner' : projectMember.role;
    return { type: 'project', id, organizationId: project?.organizationId || null, teamId: project?.teamId || null, projectId: id, userId: user.id, role, permissions: permissionsForRole(role) };
  }
  throw error('Invalid workspace type.', 400, 'invalid_workspace_type');
}

export function assertSameWorkspace(record = {}, workspace = {}) {
  const meta = record.metadata?.workspace || {};
  if (!meta.type && workspace.type === 'personal') return true;
  if (workspace.type === 'personal') return meta.type === 'personal' || !meta.type;
  if (workspace.type === 'organization') return meta.organizationId === workspace.organizationId;
  if (workspace.type === 'team') return meta.teamId === workspace.teamId;
  if (workspace.type === 'project') return meta.projectId === workspace.projectId;
  return false;
}