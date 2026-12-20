import { prisma } from '../db/prisma.js';
import { getOrganizationMember, logWorkspaceActivity } from './organization.service.js';
import { normalizeRole } from './permission.service.js';

function clean(value = '', max = 1000) { return String(value || '').trim().slice(0, max); }
function statusError(message, statusCode = 400, code = 'project_error') { return Object.assign(new Error(message), { statusCode, code }); }

export async function canAccessProject(project, user, required = 'read') {
  if (!project) return false;
  if (!project.userId && !project.organizationId) return required === 'read';
  if (project.userId === user?.id) return true;
  if (project.organizationId) {
    const orgMember = await prisma.organizationMember.findFirst({ where: { organizationId: project.organizationId, userId: user.id, status: 'active' } });
    if (orgMember && required === 'read') return true;
  }
  const projectMember = await prisma.projectMember.findFirst({ where: { projectId: project.id, userId: user.id, status: 'active' } });
  if (!projectMember) return false;
  if (required === 'read') return true;
  return ['owner', 'admin', 'manager', 'creator', 'editor'].includes(projectMember.role);
}

export async function listProjects({ user, query = {} }) {
  const orgIds = (await prisma.organizationMember.findMany({ where: { userId: user.id, status: 'active' }, select: { organizationId: true } }).catch(() => [])).map((item) => item.organizationId);
  const memberProjectIds = (await prisma.projectMember.findMany({ where: { userId: user.id, status: 'active' }, select: { projectId: true } }).catch(() => [])).map((item) => item.projectId);
  const where = { OR: [{ userId: user.id }, { id: { in: memberProjectIds } }, { organizationId: { in: orgIds } }] };
  if (query.organizationId) where.organizationId = String(query.organizationId);
  if (query.teamId) where.teamId = String(query.teamId);
  if (query.q) where.title = { contains: String(query.q), mode: 'insensitive' };
  return { projects: await prisma.project.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }) };
}

export async function createProject({ user, body = {} }) {
  const title = clean(body.title, 180);
  if (!title) throw statusError('Project title is required.', 400, 'project_title_required');
  if (body.organizationId) await getOrganizationMember({ organizationId: body.organizationId, user, required: 'projects.*' });
  const project = await prisma.project.create({ data: { title, type: body.type || 'general', status: body.status || 'draft', prompt: body.prompt || null, outputUrl: body.outputUrl || null, description: body.description ? clean(body.description, 1600) : null, organizationId: body.organizationId || null, teamId: body.teamId || null, visibility: body.visibility || (body.organizationId ? 'shared' : 'private'), metadata: body.metadata || {}, userId: user.id } });
  await prisma.projectMember.create({ data: { projectId: project.id, userId: user.id, role: 'owner' } }).catch(() => null);
  await logWorkspaceActivity({ organizationId: project.organizationId, teamId: project.teamId, projectId: project.id, userId: user.id, action: 'project.created', targetType: 'project', targetId: project.id });
  return project;
}

export async function getProject({ id, user, required = 'read' }) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw statusError('Project not found.', 404, 'project_not_found');
  if (!await canAccessProject(project, user, required)) throw statusError('Project access denied.', 403, 'project_forbidden');
  return project;
}

export async function updateProject({ id, user, body = {} }) {
  const existing = await getProject({ id, user, required: 'write' });
  const data = {};
  for (const key of ['type','status','prompt','outputUrl','description','visibility','metadata']) if (body[key] !== undefined) data[key] = body[key];
  if (body.title !== undefined) data.title = clean(body.title, 180);
  const project = await prisma.project.update({ where: { id: existing.id }, data });
  await logWorkspaceActivity({ organizationId: project.organizationId, teamId: project.teamId, projectId: project.id, userId: user.id, action: 'project.updated', targetType: 'project', targetId: project.id });
  return project;
}

export async function deleteProject({ id, user }) {
  const existing = await getProject({ id, user, required: 'write' });
  await prisma.project.delete({ where: { id: existing.id } });
  await logWorkspaceActivity({ organizationId: existing.organizationId, teamId: existing.teamId, projectId: existing.id, userId: user.id, action: 'project.deleted', targetType: 'project', targetId: existing.id });
  return { ok: true };
}

export async function addProjectMember({ user, body = {} }) {
  const project = await getProject({ id: body.projectId, user, required: 'write' });
  const member = await prisma.projectMember.upsert({ where: { projectId_userId: { projectId: project.id, userId: body.userId } }, update: { role: normalizeRole(body.role || 'viewer'), status: 'active' }, create: { projectId: project.id, userId: body.userId, role: normalizeRole(body.role || 'viewer') } });
  await logWorkspaceActivity({ organizationId: project.organizationId, teamId: project.teamId, projectId: project.id, userId: user.id, action: 'project.member.added', targetType: 'user', targetId: body.userId });
  return member;
}