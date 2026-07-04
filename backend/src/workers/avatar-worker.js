import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runAvatarWorker(options = {}) {
  return runWorkerLoop({ kind: 'avatar', ...options });
}

