import { prisma } from '../db/prisma.js';
import { listOrganizations, logWorkspaceActivity } from './organization.service.js';
import { resolveWorkspaceContext } from './organization-enforcement.service.js';

function statusError(message, statusCode = 400, code = 'workspace_error') { return Object.assign(new Error(message), { statusCode, code }); }

export async function listWorkspaces({ user }) {
  const { organizations, memberships } = await listOrganizations({ user });
  const teams = await prisma.teamMember.findMany({ where: { userId: user.id, status: 'active' }, orderBy: { updatedAt: 'desc' } }).catch(() => []);
  const projectMemberships = await prisma.projectMember.findMany({ where: { userId: user.id, status: 'active' }, orderBy: { updatedAt: 'desc' } }).catch(() => []);
  return { current: user.metadata?.workspace || { type: 'personal', id: user.id }, workspaces: [{ type: 'personal', id: user.id, name: 'Personal Workspace', role: 'owner' }, ...organizations.map((org) => ({ type: 'organization', id: org.id, name: org.name, role: memberships.find((m) => m.organizationId === org.id)?.role || 'viewer' })), ...teams.map((team) => ({ type: 'team', id: team.teamId, name: 'Team Workspace', role: team.role })), ...projectMemberships.map((project) => ({ type: 'shared', id: project.projectId, name: 'Shared Project', role: project.role }))] };
}

export async function getCurrentWorkspace({ user }) {
  const workspace = await resolveWorkspaceContext(user);
  return { workspace };
}

export async function switchWorkspace({ user, body = {} }) {
  const type = String(body.type || 'personal').toLowerCase();
  const id = body.id || user.id;
  if (type === 'organization') {
    const member = await prisma.organizationMember.findFirst({ where: { organizationId: id, userId: user.id, status: 'active' } });
    if (!member) throw statusError('Organization workspace unavailable.', 403, 'workspace_forbidden');
  } else if (type === 'team') {
    const member = await prisma.teamMember.findFirst({ where: { teamId: id, userId: user.id, status: 'active' } });
    if (!member) throw statusError('Team workspace unavailable.', 403, 'workspace_forbidden');
  } else if (type === 'shared') {
    const member = await prisma.projectMember.findFirst({ where: { projectId: id, userId: user.id, status: 'active' } });
    if (!member) throw statusError('Shared workspace unavailable.', 403, 'workspace_forbidden');
  } else if (type !== 'personal') throw statusError('Invalid workspace type.', 400, 'invalid_workspace_type');
  const workspace = { type, id, switchedAt: new Date().toISOString() };
  await prisma.user.update({ where: { id: user.id }, data: { metadata: { ...(user.metadata || {}), workspace } } }).catch(() => null);
  const resolved = await resolveWorkspaceContext({ ...user, metadata: { ...(user.metadata || {}), workspace } });
  await prisma.workspaceSession?.create({ data: { userId: user.id, workspaceType: resolved.type, workspaceId: resolved.id, organizationId: resolved.organizationId || null, teamId: resolved.teamId || null, projectId: resolved.projectId || null, permissions: resolved.permissions || [], metadata: { source: 'workspace_switch' } } }).catch(() => null);
  await logWorkspaceActivity({ organizationId: resolved.organizationId || null, teamId: resolved.teamId || null, projectId: resolved.projectId || null, userId: user.id, action: 'workspace.switched', targetType: 'workspace', targetId: id, metadata: { type } });
  return { workspace: resolved };
}