import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runWebhookWorker(options = {}) {
  return runWorkerLoop({ kind: 'webhook', ...options });
}

