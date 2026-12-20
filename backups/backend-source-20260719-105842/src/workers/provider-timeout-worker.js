import { expireTimedOutProviderJobs } from '../services/provider-async.service.js';
import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runProviderTimeoutWorker({ once = false } = {}) {
  const workerName = `provider-timeout-${process.pid}`;
  do {
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-timeout' });
    const result = await expireTimedOutProviderJobs().catch(() => ({ expired: 0 }));
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-timeout', activeJobs: result.expired || 0 });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.PROVIDER_TIMEOUT_WORKER_INTERVAL_SECONDS || 60000)));
  } while (true);
}

if (import.meta.url === `file://${process.argv[1]}`) runProviderTimeoutWorker().catch((error) => { console.error(error); process.exit(1); });
export default runProviderTimeoutWorker;
