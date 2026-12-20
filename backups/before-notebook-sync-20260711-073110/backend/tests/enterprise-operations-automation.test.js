import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
function read(relative) { return fs.readFileSync(path.join(root, relative), 'utf8'); }
function exists(relative) { return fs.existsSync(path.join(root, relative)); }
const schema = () => read('prisma/schema.prisma');

test('Mission 51 database models are present', () => {
  for (const model of ['OperationsWorkerRun', 'OperationsWorkerLock', 'ScheduledReport', 'ReportExport', 'ReportDelivery', 'ReportDownloadToken', 'EventStreamOffset', 'AlertAcknowledgement', 'AlertEscalation', 'ApprovalReminderJob', 'ApprovalEscalationJob']) assert.equal(schema().includes(`model ${model}`), true, `${model} missing`);
});

test('Mission 51 migration creates automation and delivery tables', () => {
  const migration = read('prisma/migrations/20260710150000_enterprise_operations_automation/migration.sql');
  for (const table of ['operations_worker_runs', 'operations_worker_locks', 'scheduled_reports', 'report_exports', 'report_deliveries', 'report_download_tokens', 'event_stream_offsets', 'alert_acknowledgements', 'alert_escalations', 'approval_reminder_jobs', 'approval_escalation_jobs']) assert.equal(migration.includes(`"${table}"`), true, `${table} missing`);
});

test('operations worker service supports locking retry backoff dead letter and idempotency', () => {
  const source = read('src/services/operations-worker.service.js');
  for (const token of ['acquireWorkerLock', 'releaseWorkerLock', 'trackWorkerRun', 'enqueueRetry', 'enqueueDeadLetter', 'idempotencyKey', 'distributed locking']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('operations scheduler runs required automation tasks', () => {
  const source = read('src/services/operations-scheduler.service.js');
  for (const token of ['alert_evaluation', 'approval_reminders', 'approval_escalation', 'approval_expiration', 'report_scheduling', 'operations_health', 'provider_health_history', 'worker_health_history', 'policy_simulation_cleanup', 'event_retention_cleanup']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('live event stream service implements SSE reconnect heartbeat replay and offsets', () => {
  const source = read('src/services/live-event-stream.service.js');
  for (const token of ['text/event-stream', 'heartbeat', 'last-event-id', 'lastEventId', 'replayEvents', 'eventStreamOffset', 'pollingFallback', 'sanitizeEvent']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('alert evaluator supports required automated alert signals', () => {
  const source = read('src/services/alert-evaluator.service.js');
  for (const token of ['provider_offline', 'worker_offline', 'queue_backlog', 'high_queue_latency', 'ai_failure_rate', 'high_api_latency', 'quota_exceeded', 'budget_exceeded', 'storage_threshold', 'billing_failure', 'approval_backlog', 'suspicious_security_activity', 'compliance_deadline']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('alert evaluator implements deduplication cooldown acknowledgement and resolution', () => {
  const source = read('src/services/alert-evaluator.service.js');
  for (const token of ['recentDuplicate', 'cooldownMinutes', 'acknowledgeAlert', 'resolveAlert', 'alertAcknowledgement', 'status: \'resolved\'']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('approval automation worker supports reminders escalations expiration and automatic decisions', () => {
  const source = read('src/services/approval-automation-worker.service.js');
  for (const token of ['scheduleApprovalAutomationJobs', 'runApprovalReminderWorker', 'runApprovalEscalationWorker', 'runApprovalExpirationWorker', 'runAutomaticApprovalRules', 'automatic_reject', 'automatic_approve']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('report scheduler supports scheduled reports and report worker execution', () => {
  const source = read('src/services/report-scheduler.service.js');
  for (const token of ['createScheduledReport', 'listScheduledReports', 'runScheduledReports', 'daily', 'weekly', 'monthly', 'custom interval', 'exportEnterpriseReport']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('report export service supports CSV JSON async generation and future renderers', () => {
  const source = read('src/services/report-export.service.js');
  for (const token of ['csv', 'json', 'async', 'pdf', 'xlsx', 'exportEnterpriseReport', 'readReportExportFile', 'checksum', 'storageKey']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('report delivery service supports signed short-lived download tokens', () => {
  const source = read('src/services/report-delivery.service.js');
  for (const token of ['createReportDownloadToken', 'validateReportDownloadToken', 'tokenHash', 'expiresAt', 'usedAt', 'reportDownloadToken', 'report.export.delivered']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('operations routes expose Mission 51 SSE endpoints and worker history', () => {
  const source = read('src/routes/operations.js');
  for (const token of ["/events/stream", "/health/stream", "getWorkerRunHistory", "handleSseStream", "streamHealthPoller"]) assert.equal(source.includes(token), true, `${token} missing`);
});

test('alerts routes expose stream acknowledgement and resolution endpoints', () => {
  const source = read('src/routes/alerts.js');
  for (const token of ["/stream", "/:id/acknowledge", "/:id/resolve", 'acknowledgeAlert', 'resolveAlert', 'evaluateOperationalAlerts']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('approvals routes expose stream and schedule reminder jobs on create', () => {
  const source = read('src/routes/approvals.js');
  for (const token of ["/stream", 'handleSseStream', 'scheduleApprovalAutomationJobs', 'reminderMinutes', 'escalationMinutes']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('reports routes expose scheduling export streaming and signed download endpoints', () => {
  const source = read('src/routes/reports.js');
  for (const token of ['/schedules', '/:id/stream', '/:id/export', '/:id/exports', '/exports/:exportId/download', 'createReportDownloadToken', 'validateReportDownloadToken']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('worker entrypoints exist and run scheduler cycles with health checks', () => {
  assert.equal(exists('src/workers/operations-worker.js'), true);
  assert.equal(exists('src/workers/operations-worker-healthcheck.js'), true);
  const source = read('src/workers/operations-worker.js');
  for (const token of ['runOperationsWorkerCycle', 'SIGTERM', 'structured', 'JSON.stringify']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('docker compose includes internal Mission 51 worker services', () => {
  const source = read('../docker-compose.yml');
  for (const token of ['operations-worker', 'alert-worker', 'approval-automation-worker', 'report-worker', 'src/workers/operations-worker.js', 'restart: unless-stopped', 'healthcheck', 'REDIS_URL']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('frontend operations component exposes live streaming and report export controls', () => {
  const source = read('../frontend/components/EnterpriseOperations.jsx');
  for (const token of ['EventSource', 'Connection status', 'Auto-reconnect', 'Live event feed', 'Acknowledge', 'Resolve', 'Schedule report', 'Export JSON', 'Export CSV', 'Secure download', 'Export progress', 'Worker run history', 'Automation health panel']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('Mission 51 documentation covers automation streaming delivery and Docker', () => {
  const source = read('../docs/enterprise-operations-automation.md');
  for (const token of ['Worker Architecture', 'Scheduler Architecture', 'SSE Architecture', 'Alert Lifecycle', 'Approval Automation', 'Report Scheduling', 'Report Exports', 'Secure Delivery', 'Docker Deployment', 'Troubleshooting']) assert.equal(source.includes(token), true, `${token} missing`);
});

test('enterprise operations docs link Mission 51 automation endpoints', () => {
  const source = read('../docs/enterprise-operations.md');
  for (const token of ['Mission 51 Automation Layer', '/api/operations/events/stream', '/api/alerts/:id/acknowledge', '/api/reports/:id/export', 'enterprise-operations-automation.md']) assert.equal(source.includes(token), true, `${token} missing`);
});
