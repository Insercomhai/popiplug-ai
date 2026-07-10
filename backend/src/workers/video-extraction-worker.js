import { runMediaProcessingWorker } from './media-processing-worker.js';

export async function runVideoExtractionWorker({ once = false } = {}) {
  return runMediaProcessingWorker({
    name: 'native-video-extraction',
    once,
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runVideoExtractionWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runVideoExtractionWorker;