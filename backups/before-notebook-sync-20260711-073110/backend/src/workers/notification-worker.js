import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runNotificationWorker(options = {}) {
  return runWorkerLoop({ kind: 'notification', ...options });
}

