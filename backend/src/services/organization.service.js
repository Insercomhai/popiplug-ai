import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { createNotification } from './notification.service.js';
import { normalizeRole, permissionsForRole, requirePermission } from './permission.service.js';

function statusError(message, statusCode = 400, code = 'organization_error') { return Object.assign(new Error(message), { statusCode, code }); }
function clean(value = '', max = 500) { return String(value || '').trim().slice(0, max); }
export function slugifyOrganization(value = '') { return clean(value || 'organization', 120).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'organization'; }
async function uniqueSlug(name) { const base = slugifyOrganization(name); for (let i = 0; i < 50; i += 1) { const slug = i ? `${base}-${i + 1}` : base; const found = await prisma.organization.findUnique({ where: { slug } }).catch(() => null); if (!found) return slug; } return `${base}-${Date.now()}`; }
export async function logWorkspaceActivity({ organizationId = null, teamId = null, projectId = null, userId = null, action, targetType = null, targetId = null, metadata = {} }) { return prisma.workspaceActivity?.create({ data: { organizationId, teamId, projectId, userId, action, targetType, targetId, metadata } }).catch(() => null); }

export async function getOrganizationMember({ organizationId, user, required = 'assets.read' }) {
  const member = await prisma.organizationMember.findFirst({ where: { organizationId, userId: user.id, status: 'active' } });
  if (!member) throw statusError('Organization access required.', 403, 'organization_access_required');
  requirePermission(member, required);
  return member;
}

export async function listOrganizations({ user }) {
  const memberships = await prisma.organizationMember.findMany({ where: { userId: user.id, status: 'active' }, orderBy: { updatedAt: 'desc' } });
  const ids = memberships.map((item) => item.organizationId);
  const organizations = ids.length ? await prisma.organization.findMany({ where: { id: { in: ids }, deletedAt: null }, orderBy: { updatedAt: 'desc' } }) : [];
  return { organizations, memberships };
}

export async function createOrganization({ user, body = {} }) {
  const name = clean(body.name || body.title, 160);
  if (!name) throw statusError('Organization name is required.', 400, 'organization_name_required');
  const organization = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({ data: { ownerId: user.id, name, slug: await uniqueSlug(name), description: body.description ? clean(body.description, 1200) : null, logoUrl: body.logoUrl || null, website: body.website || null, settings: body.settings || {}, branding: body.branding || {}, storage: body.storage || {}, billing: body.billing || {} } });
    await tx.organizationMember.create({ data: { organizationId: org.id, userId: user.id, role: 'owner', permissions: permissionsForRole('owner') } });
    return org;
  });
  await logWorkspaceActivity({ organizationId: organization.id, userId: user.id, action: 'organization.created', targetType: 'organization', targetId: organization.id });
  await trackAnalyticsEvent({ eventType: 'system.organization.created', category: 'enterprise', userId: user.id, metadata: { organizationId: organization.id } }).catch(() => null);
  return organization;
}

export async function updateOrganization({ id, user, body = {} }) {
  await getOrganizationMember({ organizationId: id, user, required: 'members.invite' });
  const data = {};
  for (const key of ['description','logoUrl','website','settings','branding','storage','billing']) if (body[key] !== undefined) data[key] = body[key];
  if (body.name !== undefined) data.name = clean(body.name, 160);
  const organization = await prisma.organization.update({ where: { id }, data });
  await logWorkspaceActivity({ organizationId: id, userId: user.id, action: 'organization.updated', targetType: 'organization', targetId: id });
  return organization;
}

export async function deleteOrganization({ id, user }) {
  await getOrganizationMember({ organizationId: id, user, required: 'billing.*' });
  const organization = await prisma.organization.update({ where: { id }, data: { deletedAt: new Date(), status: 'deleted' } });
  await logWorkspaceActivity({ organizationId: id, userId: user.id, action: 'organization.deleted', targetType: 'organization', targetId: id });
  return organization;
}

export async function createInvitation({ user, body = {} }) {
  const organizationId = body.organizationId;
  const member = await getOrganizationMember({ organizationId, user, required: 'members.invite' });
  const email = clean(body.email, 240).toLowerCase();
  if (!email || !email.includes('@')) throw statusError('Valid invitation email is required.', 400, 'invitation_email_required');
  const role = normalizeRole(body.role || 'viewer');
  const token = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + Math.min(Number(body.expiresHours || 168), 720) * 60 * 60 * 1000);
  const invitation = await prisma.organizationInvitation.create({ data: { organizationId, teamId: body.teamId || null, email, role, tokenHash, invitedById: user.id, expiresAt, metadata: { invitedByRole: member.role } } });
  await logWorkspaceActivity({ organizationId, teamId: body.teamId || null, userId: user.id, action: 'invitation.created', targetType: 'invitation', targetId: invitation.id, metadata: { email, role } });
  await createNotification({ userId: user.id, type: 'team_invite', title: 'Invitation created', body: `Invitation sent to ${email}.`, data: { organizationId, invitationId: invitation.id }, channels: ['in_app'] }).catch(() => null);
  return { invitation, token };
}

export async function createOrganizationApiKey({ user, body = {} }) {
  const organizationId = body.organizationId;
  await getOrganizationMember({ organizationId, user, required: 'api_keys.*' });
  const raw = `org_${crypto.randomBytes(24).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(raw).digest('hex');
  const prefix = raw.slice(0, 10);
  const apiKey = await prisma.organizationApiKey.create({ data: { organizationId, createdById: user.id, name: clean(body.name || 'Organization API key', 160), keyHash, prefix, maskedKey: `${prefix}...${raw.slice(-4)}`, permissions: body.permissions || permissionsForRole(body.role || 'viewer'), expiresAt: body.expiresAt ? new Date(body.expiresAt) : null } });
  await logWorkspaceActivity({ organizationId, userId: user.id, action: 'organization_api_key.created', targetType: 'api_key', targetId: apiKey.id });
  return { apiKey, token: raw };
}