import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { optionalAuth } from '../middleware/auth.js';
import { createRenderPlan } from '../services/ai.service.js';
import { enqueueJob } from '../services/queue.service.js';
import { debitCredits, getToolCreditCost } from '../services/credits.service.js';

const router = Router();

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const plan = await createRenderPlan(req.body);
    const creditCost = getToolCreditCost(plan.type, req.body.options || {});

    const job = await prisma.job.create({
      data: {
        type: plan.type,
        prompt: plan.prompt,
        input: { ...plan.input, creditCost },
        assetId: req.body.assetId || null,
        userId: req.user?.id || null
      }
    });

    const credits = await debitCredits({
      userId: req.user?.id || null,
      tool: plan.type,
      amount: creditCost,
      reason: 'render_created',
      jobId: job.id,
      metadata: { options: req.body.options || {} }
    });

    const queue = await enqueueJob(job);
    res.status(202).json({ status: 'queued', job, queue, credits });
  } catch (error) {
    next(error);
  }
});

export default router;
