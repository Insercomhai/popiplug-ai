import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runProviderWebhookWorker({ once = false } = {}) {
  const workerName = `provider-webhook-${process.pid}`;
  do {
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-webhook' });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.WORKER_POLL_MS || 1000)));
  } while (true);
}

if (import.meta.url === `file://${process.argv[1]}`) runProviderWebhookWorker().catch((error) => { console.error(error); process.exit(1); });
export default runProviderWebhookWorker;
