import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { executeAiRouter } from './ai-router.service.js';
import { confirmReservedCredits, getToolCreditCost, refundReservedCredits, reserveCredits } from './credits.service.js';
import { hashAnalyticsValue } from './analytics.service.js';

const DEFAULT_SCOPES = ['images:write', 'videos:write', 'voice:write', 'music:write', 'avatar:write', 'models:read', 'jobs:read', 'webhooks:write'];
const WEBHOOK_EVENTS = ['job.created', 'job.started', 'job.completed', 'job.failed', 'credits.low', 'payment.succeeded', 'payment.failed'];

export function hashApiKey(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function maskApiKey(key) {
  return `${key.slice(0, 12)}...${key.slice(-6)}`;
}

export function generateApiKey() {
  const prefix = process.env.API_KEY_PREFIX || 'pp_test';
  return `${prefix}_${crypto.randomBytes(32).toString('base64url')}`;
}

export function apiError(code, message, statusCode = 400, requestId = null) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.publicApi = true;
  error.payload = { error: { code, message, request_id: requestId || null } };
  return error;
}

export function hasScope(scopes = [], required) {
  return scopes.includes('*') || scopes.includes(required) || scopes.some((scope) => scope.endsWith(':*') && required.startsWith(scope.slice(0, -1)));
}

function today() {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function monthStart() {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function parseList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

export async function createDeveloperApp(userId, body = {}) {
  const name = String(body.name || '').trim();
  if (name.length < 2) throw Object.assign(new Error('App name is required.'), { statusCode: 400 });
  return prisma.developerApp.create({ data: { userId, name, description: body.description || null, website: body.website || null, metadata: body.metadata || {} } });
}

export async function listDeveloperApps(userId) {
  return prisma.developerApp.findMany({ where: { userId }, include: { apiKeys: true, webhooks: true }, orderBy: { createdAt: 'desc' } });
}

export async function getDeveloperApp(userId, id) {
  const app = await prisma.developerApp.findFirst({ where: { id, userId }, include: { apiKeys: true, webhooks: true, logs: { take: 50, orderBy: { createdAt: 'desc' } } } });
  if (!app) throw Object.assign(new Error('Developer app not found.'), { statusCode: 404 });
  return app;
}

export async function createApiKey(userId, body = {}) {
  const key = generateApiKey();
  const scopes = parseList(body.scopes).length ? parseList(body.scopes) : DEFAULT_SCOPES;
  const dailyQuota = Number(body.dailyQuota || process.env.PUBLIC_API_DAILY_QUOTA || 1000);
  const monthlyQuota = Number(body.monthlyQuota || process.env.PUBLIC_API_DEFAULT_MONTHLY_QUOTA || 10000);
  const record = await prisma.apiKey.create({
    data: {
      userId,
      appId: body.appId || null,
      name: body.name || 'API key',
      keyHash: hashApiKey(key),
      prefix: key.split('_').slice(0, 2).join('_'),
      maskedKey: maskApiKey(key),
      scopes,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      ipAllowlist: parseList(body.ipAllowlist),
      domainAllowlist: parseList(body.domainAllowlist),
      dailyQuota,
      monthlyQuota
    }
  });
  return { apiKey: record, key, warning: 'Store this API key now. It will not be shown again.' };
}

export async function listApiKeys(userId) {
  return prisma.apiKey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { id: true, appId: true, name: true, prefix: true, maskedKey: true, scopes: true, status: true, expiresAt: true, lastUsedAt: true, dailyQuota: true, monthlyQuota: true, createdAt: true } });
}

export async function revokeApiKey(userId, id) {
  return prisma.apiKey.updateMany({ where: { id, userId }, data: { status: 'revoked' } });
}

export async function authenticateApiRequest(req, requiredScope) {
  if (String(process.env.PUBLIC_API_ENABLED || 'true') !== 'true') throw apiError('public_api_disabled', 'Public API is disabled.', 503, req.requestId);
  const raw = String(req.headers['x-api-key'] || req.headers.authorization?.replace(/^Bearer\s+/i, '') || '').trim();
  if (!raw) throw apiError('missing_api_key', 'API key is required.', 401, req.requestId);
  const apiKey = await prisma.apiKey.findUnique({ where: { keyHash: hashApiKey(raw) }, include: { user: true, app: true } });
  if (!apiKey || apiKey.status !== 'active') throw apiError('invalid_api_key', 'Invalid or revoked API key.', 401, req.requestId);
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) throw apiError('api_key_expired', 'API key has expired.', 401, req.requestId);
  if (!hasScope(apiKey.scopes || [], requiredScope)) throw apiError('insufficient_scope', 'API key does not have permission for this endpoint.', 403, req.requestId);
  const ips = parseList(apiKey.ipAllowlist);
  if (ips.length && !ips.includes(req.ip) && !ips.includes(String(req.ip || '').replace('::ffff:', ''))) throw apiError('ip_not_allowed', 'IP address is not allowed for this API key.', 403, req.requestId);
  const domains = parseList(apiKey.domainAllowlist);
  const origin = String(req.headers.origin || req.headers.referer || '');
  if (domains.length && origin && !domains.some((domain) => origin.includes(domain))) throw apiError('domain_not_allowed', 'Domain is not allowed for this API key.', 403, req.requestId);
  await enforceRateLimit(apiKey, req);
  await prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } }).catch(() => null);
  req.apiKey = apiKey;
  req.user = apiKey.user;
  return apiKey;
}

export async function enforceRateLimit(apiKey, req) {
  const perMinute = Number(process.env.PUBLIC_API_RATE_LIMIT_PER_MINUTE || 60);
  const minute = Math.floor(Date.now() / 60000);
  const windowKey = `${req.path}:${minute}:${hashAnalyticsValue(req.ip || 'unknown')}`;
  const resetsAt = new Date((minute + 1) * 60000);
  const row = await prisma.apiRateLimit.upsert({ where: { apiKeyId_windowKey: { apiKeyId: apiKey.id, windowKey } }, update: { count: { increment: 1 } }, create: { apiKeyId: apiKey.id, windowKey, count: 1, resetsAt } });
  if (row.count > perMinute) throw apiError('rate_limited', 'API rate limit exceeded.', 429, req.requestId);
  const daily = await prisma.apiKeyUsage.aggregate({ where: { apiKeyId: apiKey.id, date: today() }, _sum: { requests: true } }).catch(() => null);
  if (Number(daily?._sum?.requests || 0) >= apiKey.dailyQuota) throw apiError('daily_quota_exceeded', 'Daily API quota exceeded.', 429, req.requestId);
  const monthly = await prisma.apiKeyUsage.aggregate({ where: { apiKeyId: apiKey.id, date: { gte: monthStart() } }, _sum: { requests: true } }).catch(() => null);
  if (Number(monthly?._sum?.requests || 0) >= apiKey.monthlyQuota) throw apiError('monthly_quota_exceeded', 'Monthly API quota exceeded.', 429, req.requestId);
}

export async function logApiRequest({ req, statusCode, credits = 0, durationMs = 0, errorCode = null, metadata = {} }) {
  const endpoint = req.originalUrl?.split('?')[0] || req.path;
  const date = today();
  if (req.apiKey?.id) {
    await prisma.apiKeyUsage.upsert({
      where: { apiKeyId_date_endpoint: { apiKeyId: req.apiKey.id, date, endpoint } },
      update: { requests: { increment: 1 }, credits: { increment: credits }, errors: statusCode >= 400 ? { increment: 1 } : undefined },
      create: { apiKeyId: req.apiKey.id, date, endpoint, requests: 1, credits, errors: statusCode >= 400 ? 1 : 0 }
    }).catch(() => null);
    await prisma.apiUsageBilling.create({ data: { apiKeyId: req.apiKey.id, userId: req.apiKey.userId, endpoint, credits, metadata } }).catch(() => null);
  }
  await prisma.apiRequest.create({ data: { apiKeyId: req.apiKey?.id || null, requestId: req.requestId || crypto.randomUUID(), method: req.method, endpoint, statusCode, credits, durationMs, ipHash: hashAnalyticsValue(req.ip || null), userAgent: String(req.headers['user-agent'] || '').slice(0, 240), errorCode, metadata } }).catch(() => null);
}

export async function createWebhook(userId, body = {}) {
  const url = String(body.url || '').trim();
  if (!/^https:\/\//i.test(url)) throw Object.assign(new Error('Webhook URL must use HTTPS.'), { statusCode: 400 });
  const events = parseList(body.events).filter((event) => WEBHOOK_EVENTS.includes(event));
  if (!events.length) throw Object.assign(new Error('At least one valid webhook event is required.'), { statusCode: 400 });
  const secret = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
  const webhook = await prisma.apiWebhook.create({ data: { userId, appId: body.appId || null, url, events, secretHash: hashApiKey(secret), retryAttempts: Number(process.env.WEBHOOK_RETRY_ATTEMPTS || 3) } });
  return { webhook, signingSecret: secret, warning: 'Store this webhook signing secret now. It will not be shown again.' };
}

export async function signWebhookPayload(secret, payload, timestamp = Math.floor(Date.now() / 1000)) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

export async function queueWebhookEvents(userId, eventType, payload) {
  const hooks = await prisma.apiWebhook.findMany({ where: { userId, status: 'active' } }).catch(() => []);
  const matching = hooks.filter((hook) => parseList(hook.events).includes(eventType));
  return Promise.all(matching.map((hook) => prisma.apiWebhookEvent.create({ data: { webhookId: hook.id, eventType, payload, status: 'pending' } })));
}

export async function runPublicAiJob({ req, category, operation, tool, scope, payload }) {
  const apiKey = await authenticateApiRequest(req, scope);
  const cost = getToolCreditCost(tool, payload);
  const reservation = await reserveCredits({ userId: apiKey.userId, tool, amount: cost, reason: 'api_job_reserved', metadata: { apiKeyId: apiKey.id, endpoint: req.path } });
  let job;
  try {
    job = await prisma.job.create({ data: { type: tool, status: 'queued', prompt: payload.prompt || null, input: payload, userId: apiKey.userId } });
    await queueWebhookEvents(apiKey.userId, 'job.created', { id: job.id, status: job.status, type: tool });
    const result = await executeAiRouter(category, operation, payload, { userId: apiKey.userId, requestId: req.requestId, apiKeyId: apiKey.id, source: 'public_api' });
    job = await prisma.job.update({ where: { id: job.id }, data: { status: 'completed', output: result, progress: 100 } });
    await confirmReservedCredits({ userId: apiKey.userId, amount: cost, tool, reason: 'api_job_charged', jobId: job.id, metadata: { apiKeyId: apiKey.id } });
    await queueWebhookEvents(apiKey.userId, 'job.completed', { id: job.id, status: job.status, type: tool });
    return { job, result, credits: cost, reservation };
  } catch (error) {
    if (job?.id) await prisma.job.update({ where: { id: job.id }, data: { status: 'failed', error: error.message } }).catch(() => null);
    await refundReservedCredits({ userId: apiKey.userId, amount: cost, tool, reason: 'api_job_failed_refund', jobId: job?.id || null, metadata: { apiKeyId: apiKey.id } }).catch(() => null);
    await queueWebhookEvents(apiKey.userId, 'job.failed', { id: job?.id || null, status: 'failed', type: tool, error: error.code || 'provider_error' }).catch(() => null);
    throw error;
  }
}

export async function getDeveloperUsage(userId) {
  const keys = await prisma.apiKey.findMany({ where: { userId }, select: { id: true } });
  const ids = keys.map((key) => key.id);
  const [usage, requests, billing] = await Promise.all([
    prisma.apiKeyUsage.findMany({ where: { apiKeyId: { in: ids } }, orderBy: { date: 'desc' }, take: 100 }).catch(() => []),
    prisma.apiRequest.findMany({ where: { apiKeyId: { in: ids } }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.apiUsageBilling.findMany({ where: { apiKeyId: { in: ids } }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => [])
  ]);
  return { usage, requests, billing };
}

export { DEFAULT_SCOPES, WEBHOOK_EVENTS };

