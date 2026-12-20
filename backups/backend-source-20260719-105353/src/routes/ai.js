import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { generateAiPlan, improvePrompt, moderateText } from '../services/ai.service.js';
import { getAiProviderManager } from '../providers/index.js';
import { executeAiRouter } from '../services/ai-router.service.js';
import { confirmReservedCredits, getToolCreditCost, refundReservedCredits, reserveCredits } from '../services/credits.service.js';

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

router.get('/providers', optionalAuth, async (req, res, next) => {
  try {
    const manager = getAiProviderManager();
    res.json({ providers: manager.list({ includeDisabled: true }) });
  } catch (error) {
    next(error);
  }
});

router.get('/providers/logs', optionalAuth, async (req, res, next) => {
  try {
    const manager = getAiProviderManager();
    res.json({ logs: manager.getLogs(Number(req.query.limit || 100)) });
  } catch (error) {
    next(error);
  }
});

router.post('/generate', requireAuth, async (req, res, next) => {
  const category = String(req.body.category || req.body.type || 'image').trim().toLowerCase();
  const operation = String(req.body.operation || req.body.tool || 'generate').trim().toLowerCase();
  const cost = getToolCreditCost(operation, req.body.options || req.body);
  let reservation = null;

  try {
    reservation = await reserveCredits({
      userId: req.user.id,
      tool: operation,
      amount: cost,
      reason: 'ai_generation_reserved',
      metadata: { category, operation }
    });

    const response = await executeAiRouter(category, operation, {
      ...req.body,
      userId: req.user.id
    }, {
      userId: req.user.id,
      requestId: req.requestId || req.id || null, source: 'api_generate', optimizer: req.body.optimizer || null, preferredProvider: req.body.provider || null, preferredModel: req.body.model || null
    });

    const credits = reservation.reserved
      ? await confirmReservedCredits({
        userId: req.user.id,
        tool: operation,
        amount: reservation.cost,
        reason: 'ai_generation_charged',
        metadata: { category, operation, provider: response.provider }
      })
      : reservation;

    res.status(202).json({ ...response, credits: { cost, balance: credits.balance } });
  } catch (error) {
    if (reservation?.reserved) {
      await refundReservedCredits({
        userId: req.user.id,
        tool: operation,
        amount: reservation.cost,
        reason: 'ai_generation_failed_refund',
        metadata: { category, operation, error: error.code || error.message }
      }).catch(() => null);
    }
    next(error);
  }
});
export default router;


