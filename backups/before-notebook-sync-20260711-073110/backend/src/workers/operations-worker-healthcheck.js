import 'dotenv/config';
import { getWorkerRunHistory } from '../services/operations-worker.service.js';
const history = await getWorkerRunHistory({ query: { limit: 5 } });
if (!history || !Array.isArray(history.runs)) process.exit(1);
console.log(JSON.stringify({ status: 'ok', runs: history.runs.length, locks: history.locks.length }));
