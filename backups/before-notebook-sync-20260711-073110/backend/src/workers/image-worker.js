import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runImageWorker(options = {}) {
  return runWorkerLoop({ kind: 'image', ...options });
}

