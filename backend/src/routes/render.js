import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { createRenderPlan } from '../services/ai.service.js';
import { createJob } from '../services/job-engine.service.js';

const router = Router();

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const plan = await createRenderPlan(req.body);
    const result = await createJob({
      user: req.user || null,
      source: 'render_api',
      body: {
        type: plan.type,
        prompt: plan.prompt,
        input: plan.input,
        options: req.body.options || {},
        assetId: req.body.assetId || null,
        model: req.body.model || plan.input?.model || null,
        provider: req.body.provider || null,
        priority: req.body.priority || null,
        idempotencyKey: req.body.idempotencyKey || req.headers['idempotency-key'] || null
      }
    });
    res.status(result.duplicate ? 200 : 202).json({ status: result.job.status, ...result });
  } catch (error) {
    next(error);
  }
});

export default router;
