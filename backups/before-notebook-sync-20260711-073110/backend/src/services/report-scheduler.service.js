import { prisma } from '../db/prisma.js';
import { generateEnterpriseReport } from './enterprise-report.service.js';
import { exportEnterpriseReport } from './report-export.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

function nextRun(interval = 'daily') { const ms = interval === 'weekly' ? 7 * 86400000 : interval === 'monthly' ? 30 * 86400000 : Number(interval) > 0 ? Number(interval) * 60000 : 86400000; return new Date(Date.now() + ms); }
function scope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null }; }

export async function createScheduledReport({ user, workspace, body = {}, req = null }) {
  const schedule = await prisma.scheduledReport?.create({ data: { ...scope(workspace), createdById: user?.id || null, name: body.name || `${body.reportType || 'usage'} scheduled report`, reportType: body.reportType || 'usage', interval: body.interval || 'daily', format: body.format || 'json', status: body.status || 'active', recipients: body.recipients || [], nextRunAt: body.nextRunAt ? new Date(body.nextRunAt) : nextRun(body.interval || 'daily'), metadata: body.metadata || {} } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'report.schedule.created', resourceType: 'scheduled_report', resourceId: schedule?.id || null }).catch(() => null);
  return schedule;
}

export async function listScheduledReports({ workspace = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.status ? { status: String(query.status) } : {}) };
  const schedules = await prisma.scheduledReport?.findMany({ where, orderBy: { nextRunAt: 'asc' }, take: 200 }).catch(() => []) || [];
  return { schedules, intervals: ['daily', 'weekly', 'monthly', 'custom interval'] };
}

export async function runScheduledReports({ user = null, workspace = null, req = null } = {}) {
  const schedules = await prisma.scheduledReport?.findMany({ where: { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), status: 'active', nextRunAt: { lte: new Date() } }, take: 50 }).catch(() => []) || [];
  const generated = [];
  for (const schedule of schedules) {
    const report = await generateEnterpriseReport({ user, workspace: { ...workspace, organizationId: schedule.organizationId || workspace?.organizationId || null }, body: { type: schedule.reportType, period: schedule.interval, title: schedule.name }, req });
    const exported = await exportEnterpriseReport({ user, workspace, id: report.id, format: schedule.format, req }).catch(() => null);
    await prisma.scheduledReport?.update({ where: { id: schedule.id }, data: { lastRunAt: new Date(), nextRunAt: nextRun(schedule.interval) } }).catch(() => null);
    generated.push({ scheduleId: schedule.id, reportId: report.id, exportId: exported?.export?.id || null });
  }
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'scheduled.reports.generated', metadata: { generated: generated.length } }).catch(() => null);
  return { generated };
}
