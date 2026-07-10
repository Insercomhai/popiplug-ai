import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { createNotification } from './notification.service.js';
import { permissionsForRole } from './permission.service.js';
import { auditOrganizationAction } from './organization-enforcement.service.js';

function statusError(message, statusCode = 400, code = 'invitation_error') { return Object.assign(new Error(message), { statusCode, code }); }
function hashToken(token = '') { return crypto.createHash('sha256').update(String(token)).digest('hex'); }

async function logAcceptance({ invitation = null, user = null, status, reason = null, metadata = {} }) {
  return prisma.invitationAcceptanceLog?.create({ data: { invitationId: invitation?.id || null, organizationId: invitation?.organizationId || null, teamId: invitation?.teamId || null, userId: user?.id || null, email: invitation?.email || user?.email || metadata.email || 'unknown', status, reason, metadata } }).catch(() => null);
}

export async function acceptInvitation({ user, token }) {
  if (!user?.id) throw statusError('Login required to accept invitation.', 401, 'unauthorized');
  const tokenHash = hashToken(token || '');
  const invitation = await prisma.organizationInvitation.findUnique({ where: { tokenHash } });
  if (!invitation) { await logAcceptance({ user, status: 'not_found', reason: 'token_not_found' }); throw statusError('Invitation not found.', 404, 'invitation_not_found'); }
  if (invitation.status === 'accepted') { await logAcceptance({ invitation, user, status: 'duplicate', reason: 'already_accepted' }); throw statusError('Invitation already accepted.', 409, 'invitation_already_accepted'); }
  if (invitation.status !== 'pending') { await logAcceptance({ invitation, user, status: 'invalid', reason: invitation.status }); throw statusError('Invitation is not pending.', 409, 'invitation_not_pending'); }
  if (new Date(invitation.expiresAt).getTime() < Date.now()) {
    await prisma.organizationInvitation.update({ where: { id: invitation.id }, data: { status: 'expired' } }).catch(() => null);
    await logAcceptance({ invitation, user, status: 'expired', reason: 'expired' });
    throw statusError('Invitation expired.', 410, 'invitation_expired');
  }
  if (String(user.email || '').toLowerCase() !== String(invitation.email || '').toLowerCase()) {
    await logAcceptance({ invitation, user, status: 'email_mismatch', reason: 'email_mismatch' });
    throw statusError('Invitation email does not match current user.', 403, 'invitation_email_mismatch');
  }
  const role = invitation.role || 'viewer';
  const result = await prisma.$transaction(async (tx) => {
    const member = await tx.organizationMember.upsert({ where: { organizationId_userId: { organizationId: invitation.organizationId, userId: user.id } }, update: { role, permissions: permissionsForRole(role), status: 'active' }, create: { organizationId: invitation.organizationId, userId: user.id, role, permissions: permissionsForRole(role) } });
    let teamMember = null;
    if (invitation.teamId) teamMember = await tx.teamMember.upsert({ where: { teamId_userId: { teamId: invitation.teamId, userId: user.id } }, update: { role, status: 'active' }, create: { teamId: invitation.teamId, userId: user.id, role } });
    const accepted = await tx.organizationInvitation.update({ where: { id: invitation.id }, data: { status: 'accepted', acceptedAt: new Date() } });
    return { member, teamMember, invitation: accepted };
  });
  await logAcceptance({ invitation: result.invitation, user, status: 'accepted' });
  await auditOrganizationAction({ workspace: { organizationId: invitation.organizationId, teamId: invitation.teamId || null }, user, action: 'invitation.accepted', targetType: 'invitation', targetId: invitation.id, metadata: { role } });
  await createNotification({ userId: user.id, type: 'team_invite', title: 'Invitation accepted', body: 'You joined the workspace.', data: { organizationId: invitation.organizationId, teamId: invitation.teamId || null }, channels: ['in_app'] }).catch(() => null);
  if (invitation.invitedById) await createNotification({ userId: invitation.invitedById, type: 'team_invite', title: 'Invitation accepted', body: `${user.email || 'A teammate'} accepted the invitation.`, data: { organizationId: invitation.organizationId, userId: user.id }, channels: ['in_app'] }).catch(() => null);
  return result;
}