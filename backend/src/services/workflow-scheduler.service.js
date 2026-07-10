import { runDueWorkflowSchedules } from './workflow-trigger.service.js';

let timer = null;

export function startWorkflowScheduler() {
  if (timer || String(process.env.WORKFLOW_SCHEDULER_ENABLED || 'true') !== 'true') return timer;
  const intervalMs = Number(process.env.WORKFLOW_SCHEDULER_INTERVAL_MS || 60000);
  timer = setInterval(() => { runDueWorkflowSchedules().catch(() => null); }, intervalMs);
  timer.unref?.();
  return timer;
}

export function stopWorkflowScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}
