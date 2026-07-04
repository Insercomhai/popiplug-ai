import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { cancelJob, createJob, getJob, getJobMetrics, listJobs, retryJob } from '../services/job-engine.service.js';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const admin = String(req.query.admin || '') === 'true';
    if (admin) return requireAdmin(req, res, async () => res.json({ data: await listJobs({ user: req.user, query: req.query, admin: true }) }));
    res.json({ data: await listJobs({ user: req.user, query: req.query, admin: false }) });
  } catch (error) { next(error); }
});

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const result = await createJob({ user: req.user || null, body: req.body, source: 'jobs_api' });
    res.status(result.duplicate ? 200 : 202).json(result);
  } catch (error) { next(error); }
});

router.get('/metrics', requireAuth, async (req, res, next) => {
  try { res.json({ metrics: await getJobMetrics() }); } catch (error) { next(error); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try { res.json({ job: await getJob(req.params.id, { user: req.user, admin: false }) }); } catch (error) { next(error); }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const job = await cancelJob(req.params.id, { user: req.user, reason: 'deleted_by_user' });
    await prisma.jobEvent?.create({ data: { jobId: job.id, type: 'job.deleted', payload: { userId: req.user.id } } }).catch(() => null);
    res.json({ job });
  } catch (error) { next(error); }
});

router.post('/:id/cancel', requireAuth, async (req, res, next) => {
  try { res.json({ job: await cancelJob(req.params.id, { user: req.user, reason: req.body.reason || 'cancelled_by_user' }) }); } catch (error) { next(error); }
});

router.post('/:id/retry', requireAuth, async (req, res, next) => {
  try { res.json(await retryJob(req.params.id, { user: req.user, reason: req.body.reason || 'manual_retry' })); } catch (error) { next(error); }
});

router.get('/:id/logs', optionalAuth, async (req, res, next) => {
  try {
    const job = await getJob(req.params.id, { user: req.user, admin: false });
    res.json({ logs: job.logs || [] });
  } catch (error) { next(error); }
});

router.get('/:id/events', optionalAuth, async (req, res, next) => {
  try {
    const job = await getJob(req.params.id, { user: req.user, admin: false });
    res.json({ events: job.events || [] });
  } catch (error) { next(error); }
});

router.get('/:id/output', optionalAuth, async (req, res, next) => {
  try {
    const job = await getJob(req.params.id, { user: req.user, admin: false });
    res.json({ output: job.outputs?.length ? job.outputs : job.output });
  } catch (error) { next(error); }
});

export default router;
