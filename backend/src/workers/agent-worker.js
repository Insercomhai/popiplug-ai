import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runAgentWorker(options = {}) {
  return runWorkerLoop({ kind: 'agent', ...options });
}

