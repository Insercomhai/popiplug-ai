import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { createApiKey, createDeveloperApp, createWebhook, getDeveloperApp, getDeveloperUsage, listApiKeys, listDeveloperApps, revokeApiKey, WEBHOOK_EVENTS } from '../services/developer.service.js';

const router = express.Router();
router.use(requireAuth);

router.post('/apps', async (req, res, next) => {
  try {
    res.status(201).json({ app: await createDeveloperApp(req.user.id, req.body) });
  } catch (error) { next(error); }
});

router.get('/apps', async (req, res, next) => {
  try {
    res.json({ apps: await listDeveloperApps(req.user.id) });
  } catch (error) { next(error); }
});

router.get('/apps/:id', async (req, res, next) => {
  try {
    res.json({ app: await getDeveloperApp(req.user.id, req.params.id) });
  } catch (error) { next(error); }
});

router.put('/apps/:id', async (req, res, next) => {
  try {
    const app = await prisma.developerApp.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: { name: req.body.name, description: req.body.description, website: req.body.website, status: req.body.status } });
    res.json({ updated: app.count });
  } catch (error) { next(error); }
});

router.delete('/apps/:id', async (req, res, next) => {
  try {
    const app = await prisma.developerApp.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: { status: 'deleted' } });
    res.json({ deleted: app.count });
  } catch (error) { next(error); }
});

router.post('/api-keys', async (req, res, next) => {
  try {
    res.status(201).json(await createApiKey(req.user.id, req.body));
  } catch (error) { next(error); }
});

router.get('/api-keys', async (req, res, next) => {
  try {
    res.json({ keys: await listApiKeys(req.user.id) });
  } catch (error) { next(error); }
});

router.delete('/api-keys/:id', async (req, res, next) => {
  try {
    res.json({ revoked: (await revokeApiKey(req.user.id, req.params.id)).count });
  } catch (error) { next(error); }
});

router.get('/usage', async (req, res, next) => {
  try {
    res.json(await getDeveloperUsage(req.user.id));
  } catch (error) { next(error); }
});

router.get('/logs', async (req, res, next) => {
  try {
    const logs = await prisma.developerLog.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ logs });
  } catch (error) { next(error); }
});

router.get('/webhooks', async (req, res, next) => {
  try {
    const webhooks = await prisma.apiWebhook.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { deliveries: { take: 20, orderBy: { createdAt: 'desc' } } }
    });
    res.json({ webhooks, events: WEBHOOK_EVENTS });
  } catch (error) { next(error); }
});

router.post('/webhooks', async (req, res, next) => {
  try {
    res.status(201).json(await createWebhook(req.user.id, req.body));
  } catch (error) { next(error); }
});

router.put('/webhooks/:id', async (req, res, next) => {
  try {
    const data = {};
    if (req.body.url !== undefined) data.url = req.body.url;
    if (req.body.events !== undefined) data.events = req.body.events;
    if (req.body.status !== undefined) data.status = req.body.status;
    const result = await prisma.apiWebhook.updateMany({ where: { id: req.params.id, userId: req.user.id }, data });
    res.json({ updated: result.count });
  } catch (error) { next(error); }
});

router.delete('/webhooks/:id', async (req, res, next) => {
  try {
    const result = await prisma.apiWebhook.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: { status: 'deleted' } });
    res.json({ deleted: result.count });
  } catch (error) { next(error); }
});

export default router;
