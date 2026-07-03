import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { getPredictionStatus, runFluxSchnell, runKling, runWanVideo } from '../services/replicate.service.js';

const router = Router();

function modelResponse(res, result) {
  res.status(202).json({
    status: 'queued',
    ...result
  });
}

router.get('/predictions', optionalAuth, async (req, res, next) => {
  try {
    const where = req.user?.id
      ? { userId: req.user.id }
      : { status: { in: ['succeeded', 'completed'] } };

    const predictions = await prisma.prediction.findMany({
      where,
      include: {
        asset: true,
        job: true
      },
      orderBy: { updatedAt: 'desc' },
      take: 24
    });

    res.json({
      status: 'ok',
      data: predictions
    });
  } catch (error) {
    next(error);
  }
});

router.get('/predictions/:id', optionalAuth, async (req, res, next) => {
  try {
    const result = await getPredictionStatus(req.params.id);

    if (result.prediction?.userId && result.prediction.userId !== req.user?.id) {
      return res.status(403).json({ error: 'forbidden' });
    }

    res.json({
      status: result.prediction.status,
      ...result
    });
  } catch (error) {
    next(error);
  }
});

router.post('/flux', optionalAuth, async (req, res, next) => {
  try {
    const result = await runFluxSchnell({
      ...req.body,
      userId: req.user?.id || null
    });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/kling', optionalAuth, async (req, res, next) => {
  try {
    const result = await runKling({
      ...req.body,
      userId: req.user?.id || null
    });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/wan', optionalAuth, async (req, res, next) => {
  try {
    const result = await runWanVideo({
      ...req.body,
      userId: req.user?.id || null
    });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

export default router;
