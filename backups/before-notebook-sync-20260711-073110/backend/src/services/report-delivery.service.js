import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { createNotification } from './notification.service.js';
import { recordAuditEvent } from './audit.service.js';

function hashToken(token) { return crypto.createHash('sha256').update(token).digest('hex'); }

export async function createReportDownloadToken({ user, workspace, exportRecord, expiresSeconds = 900 }) {
  const raw = crypto.randomBytes(32).toString('base64url');
  const token = await prisma.reportDownloadToken?.create({ data: { exportId: exportRecord.id, organizationId: exportRecord.organizationId || workspace?.organizationId || null, userId: user?.id || null, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + Number(expiresSeconds) * 1000) } }).catch(() => null);
  return { token: raw, record: token, expiresAt: token?.expiresAt || new Date(Date.now() + Number(expiresSeconds) * 1000) };
}

export async function validateReportDownloadToken({ exportId, token, user, workspace }) {
  const record = await prisma.reportDownloadToken?.findFirst({ where: { exportId, tokenHash: hashToken(token || ''), ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}) } }).catch(() => null);
  if (!record || record.usedAt || record.expiresAt <= new Date() || (record.userId && user?.id && record.userId !== user.id)) throw Object.assign(new Error('Report download token expired or invalid.'), { statusCode: 403, code: 'report_download_token_invalid' });
  await prisma.reportDownloadToken?.update({ where: { id: record.id }, data: { usedAt: new Date() } }).catch(() => null);
  return record;
}

export async function deliverReportExport({ user, workspace, exportRecord, req = null }) {
  const delivery = await prisma.reportDelivery?.create({ data: { exportId: exportRecord.id, organizationId: exportRecord.organizationId || workspace?.organizationId || null, userId: user?.id || null, channel: 'in_app', status: 'delivered', deliveredAt: new Date(), metadata: { format: exportRecord.format } } }).catch(() => null);
  await createNotification({ userId: user?.id || null, type: 'report.export.completed', title: 'Report export ready', body: `Your ${exportRecord.format} export is ready.`, metadata: { exportId: exportRecord.id } }).catch(() => null);
  await recordAuditEvent({ workspace, user, req, action: 'report.export.delivered', resourceType: 'report_export', resourceId: exportRecord.id }).catch(() => null);
  return delivery;
}
