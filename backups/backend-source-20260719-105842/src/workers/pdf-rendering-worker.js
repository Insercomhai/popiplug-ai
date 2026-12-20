import { runMediaProcessingWorker } from './media-processing-worker.js';

export async function runrunPdfRenderingWorker({ once = false } = {}) {
  return runMediaProcessingWorker({ name: 'native-pdf-rendering', once });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runrunPdfRenderingWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runrunPdfRenderingWorker;
