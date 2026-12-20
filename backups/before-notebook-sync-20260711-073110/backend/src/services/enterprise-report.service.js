import { prisma } from '../db/prisma.js';
import { getAnalyticsOverview } from './analytics.service.js';
import { auditSummary } from './audit.service.js';
import { getEnterpriseBilling } from './billing-governance.service.js';
import { getComplianceCenter } from './compliance.service.js';
import { getSecurityCenter } from './security-center.service.js';
import { getObservabilityDashboard } from './observability.service.js';
import { publishEnterpriseEvent } from './event-stream.service.js';

const REPORT_TYPES = ['daily', 'weekly', 'monthly', 'organization', 'workspace', 'provider', 'revenue', 'usage', 'compliance', 'security'];
function daysForPeriod(period = 'daily') { return period === 'monthly' ? 30 : period === 'weekly' ? 7 : 1; }
function scope(workspace = null) { return { organizationId: workspace?.organizationId || null, workspaceType: workspace?.type || null, workspaceId: workspace?.id || null, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null }; }

export async function listEnterpriseReports({ workspace = null, query = {} }) {
  const where = { ...(workspace?.organizationId ? { organizationId: workspace.organizationId } : {}), ...(query.type ? { type: String(query.type) } : {}) };
  const reports = await prisma.enterpriseReport?.findMany({ where, orderBy: { generatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
  return { reports, types: REPORT_TYPES };
}

export async function generateEnterpriseReport({ user, workspace, body = {}, req = null }) {
  const type = REPORT_TYPES.includes(body.type) ? body.type : 'daily';
  const period = body.period || type;
  const days = Number(body.days || daysForPeriod(period));
  const [analytics, audit, billing, compliance, security, observability] = await Promise.all([getAnalyticsOverview(days), auditSummary({ workspace }), getEnterpriseBilling({ workspace }), getComplianceCenter({ workspace }), getSecurityCenter({ workspace }), getObservabilityDashboard({ workspace })]);
  const metrics = { analytics, audit, billing: { wallet: billing.wallet, budgets: billing.budgets?.length || 0, costCenters: billing.costCenters?.length || 0 }, compliance: { requests: compliance.requests?.length || 0, events: compliance.events?.length || 0 }, security: { policies: security.policies?.length || 0, sessions: security.sessions?.length || 0 }, observability: { events: observability.timeline?.length || 0, alerts: observability.alerts?.length || 0, providerSuccessRate: observability.ai?.successRate || 0 }, generatedFor: { organizationId: workspace?.organizationId || null, workspaceId: workspace?.id || null } };
  const title = String(body.title || `${type} enterprise report`).slice(0, 180);
  const report = await prisma.enterpriseReport?.create({ data: { ...scope(workspace), createdById: user?.id || null, type, period, title, status: 'completed', metrics, storageKey: body.storageKey || null } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'enterprise.report.generated', resourceType: 'enterprise_report', resourceId: report?.id || null, metadata: { type, period } }).catch(() => null);
  return report || { id: null, type, period, title, status: 'completed', metrics, generatedAt: new Date() };
}
