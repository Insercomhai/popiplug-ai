import crypto from 'node:crypto';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';

const router = Router();

const restResources = [
  { method: 'GET', path: '/api/public/docs', description: 'Lista recursos, endpoints REST, SDKs e eventos de webhook.' },
  { method: 'POST', path: '/api/v1/images/generations', description: 'Cria uma geração de imagem via API key.' },
  { method: 'GET', path: '/api/jobs', description: 'Lista jobs recentes da conta autenticada.' },
  { method: 'GET', path: '/api/models', description: 'Lista modelos disponíveis para o workspace.' },
  { method: 'POST', path: '/api/public/playground', description: 'Executa uma chamada de teste segura para validar payloads.' }
];

const webhookEvents = ['job.created', 'job.progress', 'job.completed', 'job.failed', 'credits.updated', 'payment.succeeded'];
function maskKey(key) { return `${key.slice(0, 10)}...${key.slice(-4)}`; }

router.get('/docs', (req, res) => {
  res.json({ name: 'PopiPlug AI Public API', version: 'v1', baseUrl: process.env.API_BASE_URL || 'https://api.popiplug.com', authentication: 'Authorization: Bearer pk_live_or_test_key', resources: restResources, webhookEvents, sdks: ['JavaScript', 'Python', 'REST'], playground: '/developers/playground', versionedBase: '/api/v1' });
});
router.get('/sdk', (req, res) => { res.json({ javascript: { package: '@popiplug-ai/sdk', install: 'npm install @popiplug-ai/sdk', example: "import { PopiPlug } from '@popiplug-ai/sdk';\nconst client = new PopiPlug({ apiKey: process.env.POPIPLUG_API_KEY });\nawait client.images.generate({ prompt: 'studio product photo' });" }, python: { package: 'popiplug-ai', install: 'pip install popiplug-ai', example: "from popiplug_ai import PopiPlug\nclient = PopiPlug(api_key=os.environ['POPIPLUG_API_KEY'])\nclient.images.generate(prompt='studio product photo')" } }); });
router.get('/webhooks/events', (req, res) => { res.json({ events: webhookEvents }); });

router.get('/api-keys', requireAuth, (req, res) => {
  res.json({ keys: [{ id: 'key_live_default', name: 'Default live key', prefix: 'pk_live', maskedKey: 'pk_live_************8f3a', scopes: ['render:create', 'jobs:read', 'models:read'], createdAt: req.user?.createdAt || new Date().toISOString(), lastUsedAt: null }] });
});

router.post('/api-keys', requireAuth, workspaceContext({ required: 'api_keys.create', optional: false }), async (req, res, next) => {
  try {
    const governance = await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'developer.api_key.create', permission: 'api_keys.create', targetType: 'api_key', payload: req.body, skipQuota: true });
    const key = `pk_test_${crypto.randomBytes(24).toString('hex')}`;
    res.status(201).json({ governance, id: `key_${crypto.randomUUID()}`, name: req.body?.name || 'New API key', key, maskedKey: maskKey(key), scopes: req.body?.scopes || ['render:create', 'jobs:read'], warning: 'Guarde esta chave agora. Ela nao sera exibida novamente.' });
  } catch (error) { next(error); }
});

router.get('/webhooks', requireAuth, (req, res) => {
  res.json({ endpoints: [{ id: 'wh_default', url: 'https://example.com/popiplug/webhook', events: ['job.completed', 'job.failed'], status: 'ready' }] });
});

router.post('/webhooks', requireAuth, workspaceContext({ required: 'api_keys.create', optional: false }), async (req, res, next) => {
  try {
    const governance = await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'developer.webhook.register', permission: 'api_keys.create', targetType: 'webhook', payload: req.body, quotaAmount: 1 });
    res.status(201).json({ governance, id: `wh_${crypto.randomUUID()}`, url: req.body?.url, events: req.body?.events || ['job.completed'], signingSecret: `whsec_${crypto.randomBytes(18).toString('hex')}`, warning: 'Guarde o signing secret agora. Ele nao sera exibido novamente.' });
  } catch (error) { next(error); }
});

router.post('/playground', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try {
    const governance = await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'developer.sdk.access', permission: 'api_keys.create', targetType: 'developer_playground', payload: req.body, quotaAmount: 1 });
    res.json({ governance, request: req.body || {}, response: { id: `test_${crypto.randomUUID()}`, status: 'queued', model: req.body?.model || 'flux', type: req.body?.type || 'image', estimatedCredits: 24, webhookEvent: 'job.created' } });
  } catch (error) { next(error); }
});

export default router;
