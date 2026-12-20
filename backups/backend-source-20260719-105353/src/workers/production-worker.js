import { runWorker } from './worker-runner.js';
import { runMediaProcessingWorker } from './media-processing-worker.js';
import { runVideoExtractionWorker } from './video-extraction-worker.js';
import { runAudioExtractionWorker } from './audio-extraction-worker.js';
import { runPdfRenderingWorker } from './pdf-rendering-worker.js';
import { getWorkerHealth, workerDeploymentConfig } from '../services/worker-health.service.js';
import { runProviderPollingWorker } from './provider-polling-worker.js';
import { runProviderWebhookWorker } from './provider-webhook-worker.js';
import { runProviderResultFinalizer } from './provider-result-finalizer.js';
import { runProviderTimeoutWorker } from './provider-timeout-worker.js';

export async function runProductionWorker({ type = process.env.WORKER_TYPE || 'media', once = false } = {}) {
  const workerType = String(type || 'media').toLowerCase();
  const config = workerDeploymentConfig();
  if (!config.enabled) {
    console.log(JSON.stringify({ level: 'info', event: 'worker.disabled', workerType }));
    return null;
  }
  if (config.healthcheckEnabled) {
    const health = await getWorkerHealth({ includeWorkers: false });
    console.log(JSON.stringify({ level: health.status === 'ok' ? 'info' : 'warn', event: 'worker.health.startup', workerType, status: health.status, checks: health.checks }));
    if (health.status !== 'ok' && process.env.WORKER_STRICT_HEALTHCHECK === 'true') process.exit(1);
  }
  if (workerType === 'media') return runMediaProcessingWorker({ name: `media-worker-${process.pid}`, once });
  if (workerType === 'video') return runVideoExtractionWorker({ once });
  if (workerType === 'audio') return runAudioExtractionWorker({ once });
  if (workerType === 'document') return runPdfRenderingWorker({ once });
  if (workerType === 'image') return runWorker({ name: `image-worker-${process.pid}`, kind: 'image', once });
  return runWorker({ name: `${workerType}-worker-${process.pid}`, kind: workerType, once });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runProductionWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runProductionWorker;

