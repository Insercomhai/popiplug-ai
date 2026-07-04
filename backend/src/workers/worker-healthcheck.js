import { getWorkerHealth } from '../services/worker-health.service.js';

const health = await getWorkerHealth({ includeWorkers: false });
console.log(JSON.stringify(health));
process.exit(health.status === 'ok' ? 0 : 1);
