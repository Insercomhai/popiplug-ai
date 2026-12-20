import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { auditOrganizationAction } from '../services/organization-enforcement.service.js';
import { prisma } from '../db/prisma.js';
import { getPredictionStatus } from '../services/replicate.service.js';
import { executeAiRouter } from '../services/ai-router.service.js';
import {
  DEFAULT_MODEL_CATEGORIES,
  modelInclude,
  normalizeCategoryPayload,
  normalizeModelPayload,
  normalizeProviderPayload,
  serializeModel
} from '../services/model-registry.service.js';

const router = Router();

function modelResponse(res, result) {
  res.status(202).json({
    status: 'queued',
    ...result
  });
}

router.get('/', async (req, res, next) => {
  try {
    const where = {
      ...(req.query.status ? { status: String(req.query.status) } : {}),
      ...(req.query.provider ? { provider: { code: String(req.query.provider) } } : {}),
      ...(req.query.category ? { category: { slug: String(req.query.category) } } : {})
    };
    const models = await prisma.aiModel.findMany({
      where,
      include: modelInclude(),
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }]
    });
    res.json({ models: models.map(serializeModel) });
  } catch (error) {
    next(error);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await prisma.modelCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { models: true } } }
    });
    res.json({ categories: categories.length ? categories : DEFAULT_MODEL_CATEGORIES });
  } catch (error) {
    next(error);
  }
});

router.get('/providers', async (req, res, next) => {
  try {
    const providers = await prisma.aiProvider.findMany({
      orderBy: { name: 'asc' },
      include: {
        health: { orderBy: { checkedAt: 'desc' }, take: 1 },
        _count: { select: { models: true } }
      }
    });
    res.json({ providers });
  } catch (error) {
    next(error);
  }
});

router.post('/providers', async (req, res, next) => {
  try {
    const provider = await prisma.aiProvider.create({ data: normalizeProviderPayload(req.body) });
    res.status(201).json({ provider });
  } catch (error) {
    next(error);
  }
});

router.put('/providers/:id', async (req, res, next) => {
  try {
    const provider = await prisma.aiProvider.update({ where: { id: req.params.id }, data: normalizeProviderPayload(req.body) });
    res.json({ provider });
  } catch (error) {
    next(error);
  }
});

router.delete('/providers/:id', async (req, res, next) => {
  try {
    await prisma.aiProvider.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const category = await prisma.modelCategory.create({ data: normalizeCategoryPayload(req.body) });
    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const category = await prisma.modelCategory.update({ where: { id: req.params.id }, data: normalizeCategoryPayload(req.body) });
    res.json({ category });
  } catch (error) {
    next(error);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    await prisma.modelCategory.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/predictions', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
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

router.get('/predictions/:id', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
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

router.post('/flux', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
  try {
    const result = await executeAiRouter('image', 'text-to-image', { ...req.body, userId: req.user?.id || null, workspace: req.workspace || null }, { userId: req.user?.id || null, workspace: req.workspace || null, source: 'models_flux', preferredProvider: req.body.provider || 'replicate-flux', preferredModel: req.body.model || 'flux' });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/kling', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
  try {
    const result = await executeAiRouter('video', req.body.image ? 'image-to-video' : 'text-to-video', { ...req.body, userId: req.user?.id || null, workspace: req.workspace || null }, { userId: req.user?.id || null, workspace: req.workspace || null, source: 'models_kling', preferredProvider: req.body.provider || 'replicate-kling', preferredModel: req.body.model || 'kling' });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/wan', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
  try {
    const result = await executeAiRouter('video', 'image-to-video', { ...req.body, userId: req.user?.id || null, workspace: req.workspace || null }, { userId: req.user?.id || null, workspace: req.workspace || null, source: 'models_wan', preferredProvider: req.body.provider || 'replicate-wan', preferredModel: req.body.model || 'wan' });

    modelResponse(res, result);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const model = await prisma.aiModel.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
      include: modelInclude()
    });
    if (!model) return res.status(404).json({ error: 'model_not_found' });
    res.json({ model: serializeModel(model) });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, workspaceContext({ required: 'models.write', optional: false }), async (req, res, next) => {
  try {
    const data = normalizeModelPayload(req.body);
    const model = await prisma.aiModel.create({
      data: {
        ...data,
        versions: req.body.version ? { create: [{ version: String(req.body.version), status: data.status }] } : undefined,
        pricing: req.body.pricing ? { create: Array.isArray(req.body.pricing) ? req.body.pricing : [req.body.pricing] } : undefined,
        parameters: req.body.parameters ? { create: req.body.parameters } : undefined,
        metadata: { ...(data.metadata || {}), workspace: req.workspace || null },
        statusHistory: { create: [{ status: data.status, reason: 'initial registry status' }] }
      },
      include: modelInclude()
    });
    await auditOrganizationAction({ workspace: req.workspace, user: req.user, action: 'model.created', targetType: 'ai_model', targetId: model.id }).catch(() => null);
    res.status(201).json({ model: serializeModel(model) });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', requireAuth, workspaceContext({ required: 'models.write', optional: false }), async (req, res, next) => {
  try {
    const current = await prisma.aiModel.findFirst({ where: { OR: [{ id: req.params.id }, { slug: req.params.id }] } });
    if (!current) return res.status(404).json({ error: 'model_not_found' });
    const data = normalizeModelPayload({ ...current, ...req.body });
    const model = await prisma.aiModel.update({
      where: { id: current.id },
      data: {
        ...data,
        statusHistory: current.status !== data.status
          ? { create: [{ status: data.status, reason: req.body.statusReason || 'registry update' }] }
          : undefined
      },
      include: modelInclude()
    });
    res.json({ model: serializeModel(model) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, workspaceContext({ required: 'models.write', optional: false }), async (req, res, next) => {
  try {
    const current = await prisma.aiModel.findFirst({ where: { OR: [{ id: req.params.id }, { slug: req.params.id }] } });
    if (!current) return res.status(404).json({ error: 'model_not_found' });
    await auditOrganizationAction({ workspace: req.workspace, user: req.user, action: 'model.deleted', targetType: 'ai_model', targetId: current.id }).catch(() => null);
    await prisma.aiModel.delete({ where: { id: current.id } });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;



