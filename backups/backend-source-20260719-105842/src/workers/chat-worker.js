import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runChatWorker(options = {}) {
  return runWorkerLoop({ kind: 'chat', ...options });
}

