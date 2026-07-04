import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runVideoWorker(options = {}) {
  return runWorkerLoop({ kind: 'video', ...options });
}

