import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runAnalyticsWorker(options = {}) {
  return runWorkerLoop({ kind: 'analytics', ...options });
}

