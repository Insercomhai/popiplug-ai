import { prisma } from '../db/prisma.js';
import { getGovernanceDashboard } from './governance.service.js';
import { getObservabilityDashboard, getProviderHealth, getWorkerOperationsHealth, recordSystemHealth } from './observability.service.js';
import { listAlerts, evaluateAlertRules } from './alert-engine.service.js';
import { listPolicySimulations } from './simulation.service.js';
import { listApprovalAutomationRules, runApprovalAutomation } from './approval-automation.service.js';
import { listEnterpriseReports } from './enterprise-report.service.js';
import { listEnterpriseEvents, publishEnterpriseEvent } from './event-stream.service.js';
import { listQuotas } from './quota.service.js';
import { getEnterpriseBilling } from './billing-governance.service.js';

async function count(modelName, where = {}) { return prisma[modelName]?.count?.({ where }).catch(() => 0) || 0; }
function scopedWhere(workspace = null) { return workspace?.organizationId ? { organizationId: workspace.organizationId } : {}; }

export async function getOperationsDashboard({ user = null, workspace = null, req = null } = {}) {
  const [governance, observability, alerts, simulations, automation, reports, events, quotas, billing] = await Promise.all([
    getGovernanceDashboard({ workspace }),
    getObservabilityDashboard({ workspace }),
    listAlerts({ workspace, query: { limit: 50 } }),
    listPolicySimulations({ workspace, query: { limit: 20 } }),
    listApprovalAutomationRules({ workspace, query: { limit: 20 } }),
    listEnterpriseReports({ workspace, query: { limit: 20 } }),
    listEnterpriseEvents({ workspace, query: { limit: 50 } }),
    listQuotas({ workspace }),
    getEnterpriseBilling({ workspace })
  ]);
  const [organizations, users, jobs, workflows, marketplaceItems] = await Promise.all([count('organization'), count('user'), count('job'), count('workflow'), count('marketplaceItem')]);
  const dashboard = { modules: ['live_governance_dashboard', 'policy_monitor', 'approval_monitor', 'quota_dashboard', 'organization_health', 'provider_health', 'ai_usage_monitor', 'billing_monitor', 'security_monitor', 'compliance_monitor', 'audit_monitor'], metrics: { organizations, workspaces: organizations, projects: await count('project'), teams: await count('team'), users, providers: observability.providers?.length || 0, workers: observability.workers?.checks?.heartbeat?.total || 0, queues: observability.queues, credits: billing.wallet?.balance || 0, costs: billing.allocations?.reduce?.((sum, item) => sum + Number(item.amountCents || 0), 0) || 0, storage: 0, api: observability.performance?.apiResponseTime || 0, marketplace: marketplaceItems, community: await count('communityPost'), jobs, workflows }, governance, observability, alerts, simulations, automation, reports, events, quotas, billing, health: { status: alerts.events.some((item) => item.severity === 'critical' && item.status === 'open') ? 'attention' : 'operational', generatedAt: new Date().toISOString() } };
  await recordSystemHealth({ workspace, source: 'operations', component: 'dashboard', status: dashboard.health.status === 'operational' ? 'ok' : 'warning', metadata: { alerts: alerts.events.length } }).catch(() => null);
  await evaluateAlertRules({ user, workspace, req, metrics: { approval_backlog: governance.approvals?.length || 0, policy_violations: observability.errors?.totalErrors || 0, high_api_latency: observability.performance?.apiResponseTime || 0 } }).catch(() => null);
  await publishEnterpriseEvent({ workspace, user, req, source: 'governance', type: 'operations.dashboard.viewed', metadata: { modules: dashboard.modules.length } }).catch(() => null);
  return dashboard;
}

export async function getOperationsOverview(args = {}) { return getOperationsDashboard(args); }
export async function getOperationsHealth({ workspace = null } = {}) {
  const [providers, workers, alerts] = await Promise.all([getProviderHealth({ workspace }), getWorkerOperationsHealth({ workspace }), listAlerts({ workspace, query: { status: 'open', limit: 50 } })]);
  const status = alerts.events.some((item) => item.severity === 'critical') || workers.health?.status === 'error' ? 'degraded' : 'ok';
  await recordSystemHealth({ workspace, source: 'operations', component: 'health', status, metadata: { providers: providers.providers.length, alerts: alerts.events.length } }).catch(() => null);
  return { status, providers: providers.providers, workers: workers.health, alerts: alerts.events, generatedAt: new Date().toISOString() };
}
export async function getOperationsEvents({ workspace = null, query = {} } = {}) { return listEnterpriseEvents({ workspace, query }); }
export async function runOperationsAutomation({ user, workspace, req = null } = {}) { return runApprovalAutomation({ user, workspace, req, bulk: true }); }
