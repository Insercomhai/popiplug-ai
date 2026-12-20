import { runMediaProcessingWorker } from './media-processing-worker.js';

export async function runrunAudioExtractionWorker({ once = false } = {}) {
  return runMediaProcessingWorker({ name: 'native-audio-extraction', once });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runrunAudioExtractionWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runrunAudioExtractionWorker;
