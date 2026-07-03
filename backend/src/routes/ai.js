import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { generateAiPlan, improvePrompt, moderateText } from '../services/ai.service.js';

const router = Router();

router.post('/plan', optionalAuth, async (req, res, next) => {
  try {
    const plan = await generateAiPlan({
      ...req.body,
      userId: req.user?.id || null
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
});

router.post('/prompt', optionalAuth, async (req, res, next) => {
  try {
    const prompt = await improvePrompt(req.body);
    res.json({ prompt });
  } catch (error) {
    next(error);
  }
});

router.post('/moderate', optionalAuth, async (req, res, next) => {
  try {
    const moderation = await moderateText(req.body);
    res.json({ moderation });
  } catch (error) {
    next(error);
  }
});

export default router;
