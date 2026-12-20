import { cleanupNativeTempFiles } from '../services/native-media-extraction.service.js';
import { registerWorkerHeartbeat } from '../services/job-engine.service.js';

export async function runNativeMediaCleanupWorker({ once = false } = {}) {
  const workerName = `native-media-cleanup-${process.pid}`;
  do {
    await registerWorkerHeartbeat({ name: workerName, kind: 'media-native-cleanup' });
    await cleanupNativeTempFiles();
    if (once) break;
    await new Promise((resolve) => setTimeout(resolve, Number(process.env.MEDIA_NATIVE_CLEANUP_INTERVAL_MS || 300000)));
  } while (true);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runNativeMediaCleanupWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runNativeMediaCleanupWorker;
