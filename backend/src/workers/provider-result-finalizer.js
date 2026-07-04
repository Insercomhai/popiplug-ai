import { prisma } from '../db/prisma.js';
import { finalizeProviderResult } from '../services/provider-async.service.js';
import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runProviderResultFinalizer({ once = false } = {}) {
  const workerName = `provider-result-finalizer-${process.pid}`;
  do {
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-result-finalizer' });
    const job = await prisma.providerAsyncJob?.findFirst({ where: { status: { in: ['succeeded', 'failed', 'cancelled', 'expired'] }, completedAt: null }, orderBy: { updatedAt: 'asc' } }).catch(() => null);
    if (job) await finalizeProviderResult(job, job.resultPayload || {}).catch(() => null);
    await registerWorkerHeartbeat({ name: workerName, kind: 'provider-result-finalizer', activeJobs: job ? 1 : 0 });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.WORKER_POLL_MS || 1000)));
  } while (true);
}

if (import.meta.url === `file://${process.argv[1]}`) runProviderResultFinalizer().catch((error) => { console.error(error); process.exit(1); });
export default runProviderResultFinalizer;
