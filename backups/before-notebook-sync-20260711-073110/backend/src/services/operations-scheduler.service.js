import { acquireWorkerLock, releaseWorkerLock, trackWorkerRun } from './operations-worker.service.js';
import { evaluateOperationalAlerts } from './alert-evaluator.service.js';
import { runApprovalEscalationWorker, runApprovalExpirationWorker, runApprovalReminderWorker, runAutomaticApprovalRules } from './approval-automation-worker.service.js';
import { runScheduledReports } from './report-scheduler.service.js';
import { getOperationsHealth } from './operations.service.js';
import { getProviderHealth, getWorkerOperationsHealth } from './observability.service.js';
import { prisma } from '../db/prisma.js';

const TASKS = {
  alert_evaluation: evaluateOperationalAlerts,
  approval_reminders: runApprovalReminderWorker,
  approval_escalation: runApprovalEscalationWorker,
  approval_expiration: runApprovalExpirationWorker,
  approval_rules: runAutomaticApprovalRules,
  report_scheduling: runScheduledReports,
  operations_health: getOperationsHealth,
  provider_health_history: getProviderHealth,
  worker_health_history: getWorkerOperationsHealth,
  policy_simulation_cleanup: async () => prisma.policySimulation?.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - Number(process.env.POLICY_SIMULATION_RETENTION_DAYS || 90) * 86400000) } } }).catch(() => ({ count: 0 })),
  event_retention_cleanup: async () => prisma.enterpriseEvent?.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - Number(process.env.ENTERPRISE_EVENT_RETENTION_DAYS || 365) * 86400000) } } }).catch(() => ({ count: 0 }))
};

export async function runOperationsTask({ task, workerType = process.env.OPERATIONS_WORKER_TYPE || 'operations-worker', workspace = null, user = null, req = null } = {}) {
  if (!TASKS[task]) throw Object.assign(new Error('Unknown operations task.'), { statusCode: 400, code: 'unknown_operations_task' });
  const lockKey = `${workerType}:${task}:${workspace?.organizationId || 'global'}`;
  const lock = await acquireWorkerLock({ lockKey, organizationId: workspace?.organizationId || null, metadata: { task } });
  if (!lock.acquired) return { skipped: true, reason: 'locked', task };
  try {
    return await trackWorkerRun({ workerType, jobType: task, organizationId: workspace?.organizationId || null, payload: { task, idempotencyKey: `${task}:${new Date().toISOString().slice(0, 16)}` }, handler: () => TASKS[task]({ user, workspace, req }) });
  } finally {
    await releaseWorkerLock({ lockKey }).catch(() => null);
  }
}

export async function runOperationsWorkerCycle({ workerType = process.env.OPERATIONS_WORKER_TYPE || 'operations-worker', tasks = null } = {}) {
  const selected = tasks || String(process.env.OPERATIONS_WORKER_TASKS || Object.keys(TASKS).join(',')).split(',').map((item) => item.trim()).filter(Boolean);
  const results = [];
  for (const task of selected) results.push(await runOperationsTask({ task, workerType }).catch((error) => ({ task, error: error.message })));
  return { workerType, tasks: selected, results };
}

export function operationsWorkerTasks() { return Object.keys(TASKS); }
