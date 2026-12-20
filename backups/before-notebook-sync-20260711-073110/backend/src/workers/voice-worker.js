import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runVoiceWorker(options = {}) {
  return runWorkerLoop({ kind: 'voice', ...options });
}

