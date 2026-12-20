import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { getQueueStats } from '../services/queue.service.js';

const router = Router();

function setupSse(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  let closed = false;
  req.on('close', () => { closed = true; });
  return { isClosed: () => closed, write: (event, data) => { if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } };
}

router.get('/jobs', async (req, res) => {
  const sse = setupSse(req, res);
  async function send(event = 'queue') {
    const stats = await getQueueStats();
    sse.write(event, { ...stats, timestamp: new Date().toISOString() });
  }
  await send('ready');
  const interval = setInterval(() => { send().catch(() => {}); }, Number(process.env.STREAM_INTERVAL_MS || 5000));
  req.on('close', () => clearInterval(interval));
});

router.get('/jobs/:id', async (req, res) => {
  const sse = setupSse(req, res);
  let lastEvent = null;
  async function send() {
    const job = await prisma.job.findUnique({ where: { id: req.params.id }, include: { events: { orderBy: { createdAt: 'desc' }, take: 1 } } }).catch(() => null);
    if (!job) return sse.write('error', { message: 'Job not found' });
    const event = job.events?.[0] || null;
    if (event && event.id !== lastEvent) {
      lastEvent = event.id;
      sse.write(event.type, { jobId: job.id, status: job.status, progress: job.progress, queuePosition: null, estimatedCompletion: null, event });
    } else {
      sse.write('job.progress', { jobId: job.id, status: job.status, progress: job.progress, queuePosition: null, estimatedCompletion: null });
    }
  }
  await send();
  const interval = setInterval(() => { send().catch(() => {}); }, Number(process.env.STREAM_INTERVAL_MS || 5000));
  req.on('close', () => clearInterval(interval));
});

export default router;
