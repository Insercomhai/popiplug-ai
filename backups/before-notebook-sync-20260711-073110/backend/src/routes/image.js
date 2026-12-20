import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { getImageJob, getImageStatistics, IMAGE_OPERATIONS, IMAGE_STYLES, listImageHistory, publishImageToCommunity, publishImageToMarketplace, submitImageGeneration, SUPPORTED_IMAGE_MODELS } from '../services/image-engine.service.js';
import { prisma } from '../db/prisma.js';
import { getImageWorkerStats, processCompletedImageJob, refundImageJob, retryImageProcessing } from '../services/image-worker.service.js';

const router = Router();

function submit(operation) {
  return async (req, res, next) => {
    try {
      const result = await submitImageGeneration({ user: req.user, operation, body: req.body, req });
      res.status(result.duplicate ? 200 : 202).json({ status: result.job.status, ...result });
    } catch (error) {
      next(error);
    }
  };
}

router.post('/generate', requireAuth, submit(IMAGE_OPERATIONS.generate));
router.post('/edit', requireAuth, submit(IMAGE_OPERATIONS.edit));
router.post('/upscale', requireAuth, submit(IMAGE_OPERATIONS.upscale));
router.post('/remove-background', requireAuth, submit(IMAGE_OPERATIONS.removeBackground));
router.post('/replace-background', requireAuth, submit(IMAGE_OPERATIONS.replaceBackground));
router.post('/inpaint', requireAuth, submit(IMAGE_OPERATIONS.inpaint));
router.post('/outpaint', requireAuth, submit(IMAGE_OPERATIONS.outpaint));
router.post('/variation', requireAuth, submit(IMAGE_OPERATIONS.variation));


router.get('/generations/:id', requireAuth, async (req, res, next) => {
  try {
    const generation = await prisma.imageGeneration.findFirst({ where: { id: req.params.id, userId: req.user.id }, include: { outputs: { include: { mediaFile: { include: { thumbnails: true } } }, orderBy: { sortOrder: 'asc' } }, metadataRecords: true, workerLogs: { orderBy: { createdAt: 'desc' }, take: 50 }, processingFailures: { orderBy: { createdAt: 'desc' }, take: 20 }, job: true } });
    if (!generation) return res.status(404).json({ error: 'not_found' });
    res.json({ generation });
  } catch (error) { next(error); }
});

router.get('/generations/:id/outputs', requireAuth, async (req, res, next) => {
  try {
    const generation = await prisma.imageGeneration.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!generation) return res.status(404).json({ error: 'not_found' });
    const outputs = await prisma.imageGenerationOutput.findMany({ where: { generationId: generation.id }, include: { mediaFile: { include: { thumbnails: true } } }, orderBy: { sortOrder: 'asc' } });
    res.json({ outputs });
  } catch (error) { next(error); }
});

router.post('/jobs/:id/finalize', requireAuth, async (req, res, next) => {
  try {
    const job = await prisma.job.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!job) return res.status(404).json({ error: 'not_found' });
    const result = req.body.output || job.output;
    res.json(await processCompletedImageJob(job, result, { force: req.body.force === true }));
  } catch (error) { next(error); }
});

router.post('/jobs/:id/refund', requireAuth, async (req, res, next) => {
  try {
    const job = await prisma.job.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!job) return res.status(404).json({ error: 'not_found' });
    res.json(await refundImageJob(job, { reason: req.body.reason || 'manual_image_refund' }));
  } catch (error) { next(error); }
});
router.get('/jobs/:id', requireAuth, async (req, res, next) => {
  try { res.json(await getImageJob({ user: req.user, id: req.params.id })); } catch (error) { next(error); }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try { res.json({ history: await listImageHistory({ user: req.user, query: req.query }) }); } catch (error) { next(error); }
});

router.get('/styles', async (req, res) => res.json({ styles: IMAGE_STYLES }));
router.get('/models', async (req, res, next) => {
  try {
    const models = await prisma.aiModel?.findMany({ where: { category: { slug: 'image' }, status: { in: ['active', 'beta'] } }, include: { provider: true, category: true, pricing: { where: { active: true }, take: 1 } }, orderBy: { name: 'asc' } }).catch(() => []) || [];
    res.json({ models, prepared: SUPPORTED_IMAGE_MODELS });
  } catch (error) { next(error); }
});

router.post('/history/:id/publish-community', requireAuth, async (req, res, next) => {
  try { res.json(await publishImageToCommunity({ user: req.user, generationId: req.params.id })); } catch (error) { next(error); }
});

router.post('/history/:id/publish-marketplace', requireAuth, async (req, res, next) => {
  try { res.status(201).json(await publishImageToMarketplace({ user: req.user, generationId: req.params.id, body: req.body })); } catch (error) { next(error); }
});


router.get('/admin/workers', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ workers: await getImageWorkerStats() }); } catch (error) { next(error); }
});

router.get('/admin/processing', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ logs: await prisma.imageWorkerLog.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});

router.get('/admin/failures', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ failures: await prisma.imageProcessingFailure.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200), include: { generation: true, job: true } }) }); } catch (error) { next(error); }
});

router.post('/admin/failures/:id/retry', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json(await retryImageProcessing(req.params.id)); } catch (error) { next(error); }
});
router.get('/admin/statistics', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ statistics: await getImageStatistics() }); } catch (error) { next(error); }
});

export default router;

