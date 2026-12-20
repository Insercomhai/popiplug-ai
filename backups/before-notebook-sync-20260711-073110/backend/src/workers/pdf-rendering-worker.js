import { runMediaProcessingWorker } from './media-processing-worker.js';

export async function runPdfRenderingWorker({ once = false } = {}) {
  return runMediaProcessingWorker({
    name: 'native-pdf-rendering',
    once,
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPdfRenderingWorker().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export default runPdfRenderingWorker;