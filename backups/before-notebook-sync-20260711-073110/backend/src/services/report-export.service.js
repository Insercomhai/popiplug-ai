import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../db/prisma.js';
import { ensureStorage, mediaDir } from './storage.service.js';
import { deliverReportExport } from './report-delivery.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';
import { recordAuditEvent } from './audit.service.js';

const FORMATS = ['csv', 'json'];
const FUTURE_RENDERERS = ['pdf', 'xlsx'];
function scope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null }; }
function stableJson(value) { return JSON.stringify(value || {}, null, 2); }
function csvEscape(value) { const text = typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''); return `"${text.replaceAll('"', '""')}"`; }
function renderCsv(report) { const metrics = report.metrics || {}; const rows = [['section', 'key', 'value']]; for (const [section, values] of Object.entries(metrics)) { if (values && typeof values === 'object' && !Array.isArray(values)) for (const [key, value] of Object.entries(values)) rows.push([section, key, typeof value === 'object' ? JSON.stringify(value) : value]); else rows.push([section, 'value', values]); } return rows.map((row) => row.map(csvEscape).join(',')).join('\n'); }

export async function listReportExports({ workspace = null, reportId = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(reportId ? { reportId } : {}), ...(query.status ? { status: String(query.status) } : {}) };
  const exports = await prisma.reportExport?.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
  return { exports, formats: FORMATS, futureRenderers: FUTURE_RENDERERS };
}

export async function exportEnterpriseReport({ user, workspace, id, format = 'json', req = null }) {
  const cleanFormat = FORMATS.includes(format) ? format : 'json';
  const report = await prisma.enterpriseReport?.findUnique({ where: { id } }).catch(() => null);
  if (!report || (workspace?.organizationId && report.organizationId !== workspace.organizationId)) throw Object.assign(new Error('Report not found.'), { statusCode: 404, code: 'report_not_found' });
  const pending = await prisma.reportExport?.create({ data: { reportId: id, ...scope(workspace), userId: user?.id || null, format: cleanFormat, status: 'running', expiresAt: new Date(Date.now() + Number(process.env.REPORT_EXPORT_TTL_SECONDS || 86400) * 1000), metadata: { async: true } } }).catch(() => null);
  try {
    await ensureStorage();
    const body = cleanFormat === 'csv' ? renderCsv(report) : stableJson({ report, exportedAt: new Date().toISOString() });
    const storageKey = `reports/${report.organizationId || 'personal'}/${id}/${pending?.id || crypto.randomUUID()}.${cleanFormat}`;
    const target = path.resolve(mediaDir, storageKey);
    if (!target.startsWith(path.resolve(mediaDir))) throw Object.assign(new Error('Invalid report export path.'), { statusCode: 400, code: 'invalid_report_export_path' });
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, body, 'utf8');
    const checksum = crypto.createHash('sha256').update(body).digest('hex');
    const completed = pending?.id ? await prisma.reportExport.update({ where: { id: pending.id }, data: { status: 'completed', storageKey: storageKey.replaceAll('\\', '/'), sizeBytes: Buffer.byteLength(body), checksum, completedAt: new Date() } }) : { id: null, reportId: id, format: cleanFormat, status: 'completed', storageKey, checksum, sizeBytes: Buffer.byteLength(body) };
    await deliverReportExport({ user, workspace, exportRecord: completed, req }).catch(() => null);
    await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'report.export.completed', resourceType: 'report_export', resourceId: completed.id, metadata: { format: cleanFormat } }).catch(() => null);
    await recordAuditEvent({ workspace, user, req, action: 'report.export.completed', resourceType: 'report_export', resourceId: completed.id, metadata: { format: cleanFormat } }).catch(() => null);
    return { export: completed };
  } catch (error) {
    if (pending?.id) await prisma.reportExport.update({ where: { id: pending.id }, data: { status: 'failed', error: String(error.message || error).slice(0, 500), completedAt: new Date() } }).catch(() => null);
    throw error;
  }
}

export async function readReportExportFile(exportRecord) {
  if (!exportRecord?.storageKey) throw Object.assign(new Error('Report export file missing.'), { statusCode: 404, code: 'report_export_file_missing' });
  const target = path.resolve(mediaDir, exportRecord.storageKey);
  if (!target.startsWith(path.resolve(mediaDir))) throw Object.assign(new Error('Invalid report export path.'), { statusCode: 400, code: 'invalid_report_export_path' });
  return fs.readFile(target, 'utf8');
}
