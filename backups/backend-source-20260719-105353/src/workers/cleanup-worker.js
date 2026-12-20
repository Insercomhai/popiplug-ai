import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runCleanupWorker(options = {}) {
  return runWorkerLoop({ kind: 'cleanup', ...options });
}

