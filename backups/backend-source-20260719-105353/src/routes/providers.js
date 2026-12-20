import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { getAiProviderManager } from '../providers/index.js';
import { getAiRouter } from '../services/ai-router.service.js';
import { pollProviderAsyncJob, processProviderWebhook, providerAsyncConfig } from '../services/provider-async.service.js';

const router = Router();

function getProvider(id) {
  return getAiProviderManager().list({ includeDisabled: true }).find((provider) => provider.id === id);
}

function payloadTooLarge(req) {
  const length = Number(req.headers['content-length'] || 0);
  return length && length > providerAsyncConfig().webhookMaxPayloadBytes;
}

async function testProvider(id) {
  const manager = getAiProviderManager();
  const internal = manager.providers?.get?.(id);
  if (!internal) throw Object.assign(new Error('Provider not found.'), { statusCode: 404, code: 'provider_not_found' });
  const startedAt = Date.now();
  try {
    const result = await internal.execute({ operation: 'provider-test', payload: { prompt: 'health check', wait: false }, signal: AbortSignal.timeout(Number(process.env.PROVIDER_TIMEOUT_SECONDS || 30) * 1000), context: { source: 'provider_test', traceId: `test_${Date.now()}` } });
    return { status: 'ok', provider: id, latencyMs: Date.now() - startedAt, result };
  } catch (error) {
    return { status: 'error', provider: id, latencyMs: Date.now() - startedAt, error: { code: error.code || 'provider_test_failed', message: error.message } };
  }
}

router.post('/webhooks/:provider', async (req, res, next) => {
  try {
    if (payloadTooLarge(req)) return res.status(413).json({ error: 'payload_too_large' });
    const result = await processProviderWebhook({ provider: req.params.provider, payload: req.body || {}, signature: req.headers['x-provider-signature'] || req.headers['x-signature'] || req.headers['replicate-signature'], timestamp: req.headers['x-provider-timestamp'] || req.headers['x-signature-timestamp'] || req.headers['replicate-timestamp'] });
    res.status(result.status === 'duplicate' ? 200 : 202).json(result);
  } catch (error) { next(error); }
});

router.use(requireAuth);

router.get('/jobs/:id/status', async (req, res, next) => {
  try {
    const job = await prisma.providerAsyncJob?.findUnique({ where: { id: req.params.id } }).catch(() => null)
      || await prisma.providerAsyncJob?.findFirst({ where: { providerJobId: req.params.id } }).catch(() => null);
    if (!job) return res.status(404).json({ error: 'not_found' });
    res.json({ job });
  } catch (error) { next(error); }
});

router.post('/jobs/:id/poll', requireAdmin, async (req, res, next) => {
  try {
    const job = await prisma.providerAsyncJob?.findUnique({ where: { id: req.params.id } }).catch(() => null)
      || await prisma.providerAsyncJob?.findFirst({ where: { providerJobId: req.params.id } }).catch(() => null);
    if (!job) return res.status(404).json({ error: 'not_found' });
    res.status(202).json(await pollProviderAsyncJob(job));
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try { res.json({ providers: getAiRouter().listProviders() }); } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const provider = getProvider(req.params.id);
    if (!provider) return res.status(404).json({ error: 'not_found' });
    res.json({ provider, health: getAiRouter().getProviderHealth(req.params.id) });
  } catch (error) { next(error); }
});

router.post('/:id/test', requireAdmin, async (req, res, next) => {
  try { res.json(await testProvider(req.params.id)); } catch (error) { next(error); }
});

router.post('/:id/sync-models', requireAdmin, async (req, res, next) => {
  try { res.json(await getAiRouter().syncRegistry()); } catch (error) { next(error); }
});

router.get('/:id/usage', requireAdmin, async (req, res, next) => {
  try { res.json({ usage: await prisma.providerUsageDaily?.findMany({ where: { providerCode: req.params.id }, orderBy: { day: 'desc' }, take: 90 }).catch(() => []) || [] }); } catch (error) { next(error); }
});

router.get('/:id/errors', requireAdmin, async (req, res, next) => {
  try { res.json({ errors: await prisma.providerError?.findMany({ where: { providerCode: req.params.id }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [] }); } catch (error) { next(error); }
});

export default router;
