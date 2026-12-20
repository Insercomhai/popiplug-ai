import express from 'express';
import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { authenticateApiRequest, apiError, logApiRequest, runPublicAiJob } from '../services/developer.service.js';
import { getAiProviderManager } from '../providers/index.js';

const router = express.Router();

router.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || `req_${crypto.randomBytes(12).toString('hex')}`;
  res.setHeader('X-Request-Id', req.requestId);
  next();
});

function wrap(handler) {
  return async (req, res) => {
    const startedAt = Date.now();
    let credits = 0;
    try {
      const result = await handler(req, res);
      credits = Number(result?.credits || 0);
      await logApiRequest({ req, statusCode: res.statusCode || 200, credits, durationMs: Date.now() - startedAt });
    } catch (error) {
      const status = error.statusCode || error.status || 500;
      const code = error.code || (status === 402 ? 'insufficient_credits' : 'api_error');
      await logApiRequest({ req, statusCode: status, credits: 0, durationMs: Date.now() - startedAt, errorCode: code });
      res.status(status).json(error.payload || { error: { code, message: error.message || 'API request failed.', request_id: req.requestId } });
    }
  };
}

function publicJob(category, operation, tool, scope) {
  return wrap(async (req, res) => {
    const output = await runPublicAiJob({ req, category, operation, tool, scope, payload: req.body || {} });
    res.status(202).json({ id: output.job.id, object: 'job', status: output.job.status, credits: output.credits, data: output.result?.result || output.result, request_id: req.requestId });
    return output;
  });
}

router.post('/images/generations', publicJob('image', 'text-to-image', 'text-to-image', 'images:write'));
router.post('/images/edits', publicJob('image', 'image-to-image', 'image-to-image', 'images:write'));
router.post('/images/upscale', publicJob('image', 'upscaler', 'upscaler', 'images:write'));
router.post('/videos/generations', publicJob('video', 'text-to-video', 'text-to-video', 'videos:write'));
router.post('/videos/image-to-video', publicJob('video', 'image-to-video', 'image-to-video', 'videos:write'));
router.post('/voice/text-to-speech', publicJob('voice', 'text-to-speech', 'text-to-speech', 'voice:write'));
router.post('/voice/clone', publicJob('voice', 'voice-clone', 'voice-clone', 'voice:write'));
router.post('/music/generations', publicJob('music', 'music-generator', 'music-generator', 'music:write'));
router.post('/avatar/talking-avatar', publicJob('avatar', 'talking-avatar', 'talking-avatar', 'avatar:write'));

router.get('/jobs/:id', wrap(async (req, res) => {
  const apiKey = await authenticateApiRequest(req, 'jobs:read');
  const job = await prisma.job.findFirst({ where: { id: req.params.id, userId: apiKey.userId } });
  if (!job) throw apiError('not_found', 'Job not found.', 404, req.requestId);
  res.json({ id: job.id, object: 'job', status: job.status, type: job.type, output: job.output, error: job.error, created_at: job.createdAt, request_id: req.requestId });
  return { credits: 0 };
}));

router.get('/models', wrap(async (req, res) => {
  await authenticateApiRequest(req, 'models:read');
  res.json({ object: 'list', data: getAiProviderManager().list().map((provider) => ({ id: provider.id, category: provider.category, capabilities: provider.capabilities, enabled: provider.enabled })), request_id: req.requestId });
  return { credits: 0 };
}));

router.get('/webhooks', wrap(async (req, res) => {
  const apiKey = await authenticateApiRequest(req, 'webhooks:write');
  const webhooks = await prisma.apiWebhook.findMany({ where: { userId: apiKey.userId, status: 'active' }, select: { id: true, url: true, events: true, status: true, createdAt: true } });
  res.json({ object: 'list', data: webhooks, request_id: req.requestId });
  return { credits: 0 };
}));

export default router;
