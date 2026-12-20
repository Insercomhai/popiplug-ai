import { prisma } from '../db/prisma.js';
import { processMediaFile } from '../services/media-processor.service.js';
import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runMediaProcessingWorker({ name = null, once = false } = {}) {
  const workerName = name || `media-processing-${process.pid}`;
  await registerWorkerHeartbeat({ name: workerName, kind: 'media-processing' });
  do {
    const job = await prisma.mediaProcessingJob?.findFirst({ where: { status: 'queued' }, orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] }).catch(() => null);
    if (job?.fileId) {
      await processMediaFile(job.fileId, { force: true, source: 'media_processing_worker', jobId: job.id }).catch(() => null);
    }
    await registerWorkerHeartbeat({ name: workerName, kind: 'media-processing', activeJobs: job ? 1 : 0 });
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.MEDIA_PROCESSING_WORKER_POLL_MS || process.env.WORKER_POLL_MS || 1000)));
  } while (true);
}

export default runMediaProcessingWorker;