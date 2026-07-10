import { prisma } from '../db/prisma.js';
import { getOrganizationMember, logWorkspaceActivity, slugifyOrganization } from './organization.service.js';
import { normalizeRole, permissionsForRole } from './permission.service.js';

function clean(value = '', max = 500) { return String(value || '').trim().slice(0, max); }
function statusError(message, statusCode = 400, code = 'team_error') { return Object.assign(new Error(message), { statusCode, code }); }

export async function listTeams({ user, query = {} }) {
  const orgIds = (await prisma.organizationMember.findMany({ where: { userId: user.id, status: 'active' }, select: { organizationId: true } })).map((item) => item.organizationId);
  const where = { deletedAt: null };
  if (query.organizationId) {
    if (!orgIds.includes(String(query.organizationId))) throw statusError('Organization access required.', 403, 'organization_access_required');
    where.organizationId = String(query.organizationId);
  } else where.organizationId = { in: orgIds };
  const teams = orgIds.length ? await prisma.team.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }) : [];
  const memberships = await prisma.teamMember.findMany({ where: { userId: user.id, status: 'active' } }).catch(() => []);
  return { teams, memberships };
}

export async function createTeam({ user, body = {} }) {
  const organizationId = body.organizationId;
  await getOrganizationMember({ organizationId, user, required: 'teams.*' });
  const name = clean(body.name, 160);
  if (!name) throw statusError('Team name is required.', 400, 'team_name_required');
  const team = await prisma.team.create({ data: { organizationId, parentId: body.parentId || null, name, slug: slugifyOrganization(name), type: body.type || 'team', description: body.description ? clean(body.description, 1200) : null, settings: body.settings || {}, metadata: body.metadata || {}, createdById: user.id } });
  await prisma.teamMember.create({ data: { teamId: team.id, userId: user.id, role: 'owner' } });
  await logWorkspaceActivity({ organizationId, teamId: team.id, userId: user.id, action: 'team.created', targetType: 'team', targetId: team.id });
  return team;
}

export async function addTeamMember({ user, body = {} }) {
  const team = await prisma.team.findUnique({ where: { id: body.teamId } });
  if (!team || team.deletedAt) throw statusError('Team not found.', 404, 'team_not_found');
  await getOrganizationMember({ organizationId: team.organizationId, user, required: 'members.invite' });
  const member = await prisma.teamMember.upsert({ where: { teamId_userId: { teamId: team.id, userId: body.userId } }, update: { role: normalizeRole(body.role || 'viewer'), status: 'active' }, create: { teamId: team.id, userId: body.userId, role: normalizeRole(body.role || 'viewer') } });
  await prisma.organizationMember.upsert({ where: { organizationId_userId: { organizationId: team.organizationId, userId: body.userId } }, update: { status: 'active' }, create: { organizationId: team.organizationId, userId: body.userId, role: body.organizationRole || 'viewer', permissions: permissionsForRole(body.organizationRole || 'viewer') } }).catch(() => null);
  await logWorkspaceActivity({ organizationId: team.organizationId, teamId: team.id, userId: user.id, action: 'team.member.added', targetType: 'user', targetId: body.userId });
  return member;
}