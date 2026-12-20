import { prisma } from '../db/prisma.js';
import { pollProviderAsyncJob } from '../services/provider-async.service.js';
import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runProviderPollingWorker({ once = false } = {}) {
  const workerName = `provider-polling-${process.pid}`;
  do {
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-polling' });
    const job = await prisma.providerAsyncJob?.findFirst({ where: { status: { in: ['queued', 'starting', 'processing'] }, pollUrl: { not: null } }, orderBy: [{ lastPolledAt: 'asc' }, { createdAt: 'asc' }] }).catch(() => null);
    if (job) await pollProviderAsyncJob(job).catch(() => null);
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-polling', activeJobs: job ? 1 : 0 });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.PROVIDER_POLLING_INTERVAL_SECONDS || 30) * 1000));
  } while (true);
}

if (import.meta.url === `file://${process.argv[1]}`) runProviderPollingWorker().catch((error) => { console.error(error); process.exit(1); });
export default runProviderPollingWorker;
