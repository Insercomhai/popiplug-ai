import 'dotenv/config';
import { runOperationsWorkerCycle } from '../services/operations-scheduler.service.js';

const intervalMs = Math.max(10000, Number(process.env.OPERATIONS_WORKER_INTERVAL_MS || 60000));
let stopped = false;
async function tick() { const result = await runOperationsWorkerCycle({ workerType: process.env.OPERATIONS_WORKER_TYPE || 'operations-worker' }).catch((error) => ({ error: error.message })); console.log(JSON.stringify({ structured: true, level: result.error ? 'error' : 'info', worker: process.env.OPERATIONS_WORKER_TYPE || 'operations-worker', result, ts: new Date().toISOString() })); }
process.on('SIGTERM', () => { stopped = true; });
process.on('SIGINT', () => { stopped = true; });
await tick();
while (!stopped) { await new Promise((resolve) => setTimeout(resolve, intervalMs)); if (!stopped) await tick(); }
