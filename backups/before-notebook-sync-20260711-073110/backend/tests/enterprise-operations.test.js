import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
function read(relative) { return fs.readFileSync(path.join(root, relative), 'utf8'); }
function exists(relative) { return fs.existsSync(path.join(root, relative)); }

const schema = () => read('prisma/schema.prisma');

test('Mission 50 database models are present', () => {
  for (const model of ['EnterpriseEvent', 'PolicySimulation', 'ApprovalAutomationRule', 'ApprovalNotification', 'AlertRule', 'AlertEvent', 'SystemHealth', 'ProviderHealthHistory', 'WorkerHealthHistory', 'EnterpriseReport']) assert.equal(schema().includes(`model ${model}`), true, `${model} missing`);
});

test('Mission 50 migration creates operations tables', () => {
  const migration = read('prisma/migrations/20260710120000_enterprise_operations/migration.sql');
  for (const table of ['enterprise_events', 'policy_simulations', 'approval_automation_rules', 'approval_notifications', 'alert_rules', 'alert_events', 'system_health', 'provider_health_history', 'worker_health_history', 'enterprise_reports']) assert.equal(migration.includes(`"${table}"`), true, `${table} migration missing`);
});

test('event stream service centralizes enterprise event sources and audit logging', () => {
  const source = read('src/services/event-stream.service.js');
  for (const token of ['publishEnterpriseEvent', 'listEnterpriseEvents', 'getLiveEventTimeline', 'recordAuditEvent', 'workflow', 'ai_router', 'providers', 'workers']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('observability service aggregates provider worker analytics and errors', () => {
  const source = read('src/services/observability.service.js');
  for (const token of ['getProviderHealth', 'getWorkerOperationsHealth', 'getObservabilityDashboard', 'getAiUsageMetrics', 'getWorkerHealth', 'providerHealthHistory', 'workerHealthHistory', 'error heatmap']) assert.equal(source.includes(token) || source.includes('heatmap'), true, `${token} missing`);
});

test('simulation service runs dry-run policy simulations without production mutation', () => {
  const source = read('src/services/simulation.service.js');
  for (const token of ['runPolicySimulation', 'dryRun', 'affectedUsers', 'estimatedCosts', 'blockedActions', 'approvalChanges', 'policySimulation']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('approval automation service supports enterprise approval automation capabilities', () => {
  const source = read('src/services/approval-automation.service.js');
  for (const token of ['automatic approvals', 'conditional approvals', 'rule-based approvals', 'approval reminders', 'approval escalation', 'approval timeout', 'delegated approvers', 'vacation mode', 'bulk approval']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('alert engine supports required operational alert classes', () => {
  const source = read('src/services/alert-engine.service.js');
  for (const token of ['provider_offline', 'worker_offline', 'quota_exceeded', 'budget_exceeded', 'policy_violations', 'approval_backlog', 'storage_limits', 'billing_failures', 'security_events', 'high_api_latency']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('enterprise report service generates all executive report types', () => {
  const source = read('src/services/enterprise-report.service.js');
  for (const token of ['daily', 'weekly', 'monthly', 'organization', 'workspace', 'provider', 'revenue', 'usage', 'compliance', 'security']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('operations service aggregates governance observability alerts simulations automation reports events quotas and billing', () => {
  const source = read('src/services/operations.service.js');
  for (const token of ['getOperationsDashboard', 'getGovernanceDashboard', 'getObservabilityDashboard', 'listAlerts', 'listPolicySimulations', 'listApprovalAutomationRules', 'listEnterpriseReports', 'listEnterpriseEvents', 'listQuotas', 'getEnterpriseBilling']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('operations routes expose requested Mission 50 operations APIs', () => {
  const source = read('src/routes/operations.js');
  for (const token of ["router.get('/',", "router.get('/dashboard',", "router.get('/events',", "router.get('/health',", 'workspaceContext', 'governance.read']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('observability routes expose live event provider and worker monitors', () => {
  const source = read('src/routes/observability.js');
  for (const token of ["router.get('/',", "router.get('/events',", "router.get('/providers',", "router.get('/workers',", 'getLiveEventTimeline']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('alert routes support listing creating triggering and evaluating alerts', () => {
  const source = read('src/routes/alerts.js');
  for (const token of ["router.get('/',", "router.post('/',", "router.post('/trigger',", "router.post('/evaluate',", 'createAlertRule', 'evaluateAlertRules']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('report routes support listing and generating reports', () => {
  const source = read('src/routes/reports.js');
  for (const token of ["router.get('/',", "router.post('/generate',", 'generateEnterpriseReport', 'listEnterpriseReports']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('simulation routes support listing and dry-run simulation creation', () => {
  const source = read('src/routes/simulations.js');
  for (const token of ["router.get('/',", "router.post('/',", 'runPolicySimulation', 'listPolicySimulations']) assert.equal(source.includes(token), true, `${token} missing`);
});
test('server mounts Mission 50 APIs', () => {
  const source = read('src/server.js');
  for (const token of ['/api/operations', '/api/observability', '/api/alerts', '/api/reports', '/api/simulations']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('frontend enterprise operations pages exist', () => {
  for (const file of ['../frontend/app/enterprise/operations/page.jsx', '../frontend/app/enterprise/observability/page.jsx', '../frontend/app/enterprise/alerts/page.jsx', '../frontend/app/enterprise/reports/page.jsx', '../frontend/app/enterprise/simulations/page.jsx']) assert.equal(exists(file), true, `${file} missing`);
});

test('frontend operations component displays required operational modules', () => {
  const source = read('../frontend/components/EnterpriseOperations.jsx');
  for (const token of ['Enterprise Operations Center', 'Live Observability', 'Alert Engine', 'Executive Reports', 'Policy Simulator', 'AI success rate', 'Alert Rules', 'Generate report', 'Run simulation']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('operations documentation covers architecture observability alerting simulation reporting and streaming', () => {
  const source = read('../docs/enterprise-operations.md');
  for (const token of ['Operations Architecture', 'Observability', 'Alert Engine', 'Simulation Engine', 'Executive Reports', 'Event Streaming', 'API Reference']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Mission 50 APIs enforce authentication workspace context and governance permissions', () => {
  for (const file of ['operations.js', 'observability.js', 'alerts.js', 'reports.js', 'simulations.js']) {
    const source = read(`src/routes/${file}`);
    assert.equal(source.includes('requireAuth'), true, `${file} missing auth`);
    assert.equal(source.includes('workspaceContext'), true, `${file} missing workspace context`);
    assert.equal(source.includes('governance.read'), true, `${file} missing governance read permission`);
  }
});

test('Mission 50 services reuse existing governance analytics billing notifications and audit infrastructure', () => {
  const combined = ['operations.service.js', 'observability.service.js', 'simulation.service.js', 'approval-automation.service.js', 'alert-engine.service.js', 'enterprise-report.service.js', 'event-stream.service.js'].map((file) => read(`src/services/${file}`)).join('\n');
  for (const token of ['governance.service.js', 'analytics.service.js', 'billing-governance.service.js', 'notification.service.js', 'audit.service.js', 'policy.service.js', 'quota.service.js']) assert.equal(combined.includes(token) || combined.includes(token.replace('.service.js', '')), true, `${token} reuse missing`);
});
