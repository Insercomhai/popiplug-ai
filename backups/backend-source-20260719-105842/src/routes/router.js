import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { auditLog } from '../middleware/security.js';
import { getAiRouter } from '../services/ai-router.service.js';

const router = Router();

router.get('/status', optionalAuth, async (req, res, next) => {
  try {
    res.json(getAiRouter().status());
  } catch (error) {
    next(error);
  }
});

router.get('/providers', optionalAuth, async (req, res, next) => {
  try {
    res.json({ providers: getAiRouter().listProviders() });
  } catch (error) {
    next(error);
  }
});

router.get('/models', optionalAuth, async (req, res, next) => {
  try {
    const models = await getAiRouter().listModels();
    res.json({ models });
  } catch (error) {
    next(error);
  }
});

router.post('/test', optionalAuth, async (req, res, next) => {
  try {
    auditLog('ai-router.test', req, { category: req.body.category, operation: req.body.operation });
    const category = String(req.body.category || 'image').toLowerCase();
    const operation = String(req.body.operation || req.body.tool || 'text-to-image').toLowerCase();
    const dryRun = req.body.dryRun !== false;
    if (dryRun) {
      const routerService = getAiRouter();
      const model = await routerService.selectModel({ category, operation, preferredModel: req.body.model });
      const providers = routerService.selectProviders({ category, operation, preferredProvider: req.body.provider, optimizer: req.body.optimizer, model });
      return res.json({ dryRun: true, category, operation, model, providers: providers.map((provider) => ({ id: provider.id, name: provider.name, priority: provider.priority })) });
    }
    const result = await getAiRouter().execute(category, operation, req.body.payload || req.body, { userId: req.user?.id || null, source: 'router_test', optimizer: req.body.optimizer, preferredProvider: req.body.provider, preferredModel: req.body.model, maxRetries: req.body.maxRetries });
    res.status(202).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/sync', optionalAuth, async (req, res, next) => {
  try {
    auditLog('ai-router.sync', req, {});
    const result = await getAiRouter().syncRegistry();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/health', optionalAuth, async (req, res, next) => {
  try {
    res.json({ providers: getAiRouter().listProviders().map((provider) => ({ id: provider.id, name: provider.name, health: provider.health })) });
  } catch (error) {
    next(error);
  }
});

router.get('/audit', optionalAuth, async (req, res, next) => {
  try {
    res.json({ audit: getAiRouter().getAudit(Number(req.query.limit || 100)) });
  } catch (error) {
    next(error);
  }
});

export default router;
