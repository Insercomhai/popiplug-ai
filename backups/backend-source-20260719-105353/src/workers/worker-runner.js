import { dequeueJob } from '../services/queue.service.js';
import { processJob, registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runWorker({ name, kind, once = false } = {}) {
  const workerName = name || `${kind || 'generic'}-${process.pid}`;
  await registerWorkerHeartbeat({ name: workerName, kind: kind || 'generic' });
  do {
    const item = await dequeueJob(kind || 'generic');
    if (item?.id) await processJob(item.id, { workerName, workerKind: kind || item.type || 'generic' });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.WORKER_POLL_MS || 1000)));
  } while (true);
}
