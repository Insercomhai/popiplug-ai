import { runWorker as runWorkerLoop } from './worker-runner.js';

export function runMusicWorker(options = {}) {
  return runWorkerLoop({ kind: 'music', ...options });
}

