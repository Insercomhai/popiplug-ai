import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { prisma } from '../db/prisma.js';
import { getAiProviderManager } from '../providers/index.js';

const SENSITIVE_KEYS = new Set(['email', 'password', 'token', 'accessToken', 'refreshToken', 'secret', 'apiKey', 'authorization', 'cookie', 'card', 'cpf']);
const EVENT_ALLOWLIST = new Set(['page_view', 'signup_started', 'login_started', 'tool_opened', 'ai_job_started', 'ai_job_completed', 'marketplace_viewed', 'community_viewed', 'billing_viewed']);

function enabled(name, fallback = 'true') {
  return String(process.env[name] || fallback).toLowerCase() === 'true';
}

function model(name) {
  return prisma[name] || null;
}

export function startOfDay(value = new Date()) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function hashAnalyticsValue(value) {
  if (!value) return null;
  const salt = process.env.ANALYTICS_HASH_SALT || process.env.JWT_SECRET || 'popiplug-analytics-dev-salt';
  return crypto.createHash('sha256').update(`${salt}:${value}`).digest('hex');
}

export function sanitizeAnalyticsMetadata(input = {}) {
  const output = {};
  for (const [key, value] of Object.entries(input || {})) {
    const normalized = key.toLowerCase();
    if (SENSITIVE_KEYS.has(normalized) || [...SENSITIVE_KEYS].some((item) => normalized.includes(item))) continue;
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) output[key] = String(value).slice(0, 300);
    else if (Array.isArray(value)) output[key] = value.slice(0, 20).map((item) => typeof item === 'object' ? '[object]' : String(item).slice(0, 120));
    else output[key] = '[object]';
  }
  return output;
}

async function safeCount(modelName, args = {}) {
  const delegate = model(modelName);
  if (!delegate?.count) return 0;
  return delegate.count(args).catch(() => 0);
}

async function safeSum(modelName, field, where = {}) {
  const delegate = model(modelName);
  if (!delegate?.aggregate) return 0;
  const result = await delegate.aggregate({ where, _sum: { [field]: true } }).catch(() => null);
  return Number(result?._sum?.[field] || 0);
}

async function safeAvg(modelName, field, where = {}) {
  const delegate = model(modelName);
  if (!delegate?.aggregate) return 0;
  const result = await delegate.aggregate({ where, _avg: { [field]: true } }).catch(() => null);
  return Math.round(Number(result?._avg?.[field] || 0));
}

function dateRange(days = 30) {
  const from = new Date(Date.now() - Number(days || 30) * 24 * 60 * 60 * 1000);
  return { gte: from };
}

export async function trackAnalyticsEvent({ req = null, eventType, category = 'product', metadata = {}, userId = null, sessionId = null }) {
  if (!enabled('ANALYTICS_ENABLED')) return { skipped: true };
  const cleanType = String(eventType || '').trim().slice(0, 80);
  if (!cleanType || (!EVENT_ALLOWLIST.has(cleanType) && !cleanType.startsWith('admin.') && !cleanType.startsWith('system.'))) {
    throw Object.assign(new Error('Invalid analytics event type.'), { statusCode: 400, code: 'invalid_event_type' });
  }

  const event = await prisma.analyticsEvent?.create({
    data: {
      eventType: cleanType,
      category: String(category || 'product').slice(0, 60),
      userId: userId || req?.user?.id || null,
      sessionHash: hashAnalyticsValue(sessionId || req?.headers?.['x-analytics-session'] || null),
      ipHash: hashAnalyticsValue(req?.ip || null),
      path: String(req?.body?.path || req?.originalUrl || '').slice(0, 240) || null,
      referrer: String(req?.headers?.referer || '').slice(0, 240) || null,
      userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 240) || null,
      metadata: sanitizeAnalyticsMetadata(metadata)
    }
  }).catch(() => null);

  const date = startOfDay();
  const effectiveUserId = userId || req?.user?.id || null;
  if (effectiveUserId && prisma.userActivitySummary) {
    await prisma.userActivitySummary.upsert({
      where: { userId_date: { userId: effectiveUserId, date } },
      update: { events: { increment: 1 }, lastActivityAt: new Date() },
      create: { userId: effectiveUserId, date, events: 1, lastActivityAt: new Date() }
    }).catch(() => null);
  }

  return { event };
}

export async function getUserMetrics(days = 30) {
  const createdAt = dateRange(days);
  const [totalUsers, newUsers, activeUsers, returningUsers, logins] = await Promise.all([
    safeCount('user', { where: { deletedAt: null } }),
    safeCount('user', { where: { createdAt } }),
    safeCount('userActivitySummary', { where: { date: createdAt, events: { gt: 0 } } }),
    safeCount('userActivitySummary', { where: { date: createdAt, events: { gt: 1 } } }),
    safeCount('loginHistory', { where: { createdAt, status: 'success' } })
  ]);
  const deleted = await safeCount('user', { where: { deletedAt: { not: null } } });
  return { totalUsers, newUsers, activeUsers, returningUsers, churn: deleted, loginFrequency: logins };
}

export async function getRevenueMetrics(days = 30) {
  const createdAt = dateRange(days);
  const [totalRevenue, subscriptions, canceledSubscriptions, creditPurchases, failedPayments, refunds] = await Promise.all([
    safeSum('payment', 'amount', { createdAt, status: { in: ['paid', 'succeeded', 'completed'] } }),
    safeCount('subscription', { where: { createdAt } }),
    safeCount('subscription', { where: { updatedAt: createdAt, status: { in: ['canceled', 'cancelled', 'deleted'] } } }),
    safeCount('payment', { where: { createdAt, type: { in: ['credits', 'checkout'] }, status: { in: ['paid', 'succeeded', 'completed'] } } }),
    safeCount('payment', { where: { createdAt, status: { in: ['failed', 'payment_failed'] } } }),
    safeCount('creditLedger', { where: { createdAt, reason: { contains: 'refund', mode: 'insensitive' } } })
  ]);
  const mrr = await safeSum('plan', 'priceCents', { active: true });
  return { totalRevenue, monthlyRecurringRevenue: mrr, subscriptions, canceledSubscriptions, creditPurchases, failedPayments, refunds };
}

export async function getCreditMetrics(days = 30) {
  const createdAt = dateRange(days);
  const [creditsSold, creditsUsed, creditsRefunded, walletTotal, users] = await Promise.all([
    safeSum('payment', 'credits', { createdAt, status: { in: ['paid', 'succeeded', 'completed'] } }),
    safeSum('creditLedger', 'amount', { createdAt, amount: { lt: 0 } }).then((value) => Math.abs(value)),
    safeSum('creditLedger', 'amount', { createdAt, reason: { contains: 'refund', mode: 'insensitive' } }),
    safeSum('userCredits', 'balance'),
    safeCount('user')
  ]);
  return { creditsSold, creditsUsed, creditsRefunded, creditsExpired: 0, averageCreditsPerUser: users ? Math.round(walletTotal / users) : 0 };
}

export async function getAiUsageMetrics(days = 30) {
  const createdAt = dateRange(days);
  const jobs = await prisma.job?.findMany({ where: { createdAt }, select: { type: true, status: true, createdAt: true, updatedAt: true } }).catch(() => []) || [];
  const groups = { image: 0, video: 0, voice: 0, music: 0, avatar: 0, failedJobs: 0, averageProcessingMs: 0 };
  let totalMs = 0;
  for (const job of jobs) {
    const type = String(job.type || '').toLowerCase();
    if (type.includes('video')) groups.video += 1;
    else if (type.includes('voice') || type.includes('speech') || type.includes('dub')) groups.voice += 1;
    else if (type.includes('music') || type.includes('sound')) groups.music += 1;
    else if (type.includes('avatar')) groups.avatar += 1;
    else groups.image += 1;
    if (job.status === 'failed') groups.failedJobs += 1;
    totalMs += Math.max(0, new Date(job.updatedAt).getTime() - new Date(job.createdAt).getTime());
  }
  groups.averageProcessingMs = jobs.length ? Math.round(totalMs / jobs.length) : 0;
  const providerLogs = getAiProviderManager().getLogs(500);
  const providerUsage = providerLogs.reduce((acc, log) => {
    acc[log.providerId] ||= { success: 0, errors: 0 };
    if (log.status === 'success') acc[log.providerId].success += 1;
    if (log.status === 'error') acc[log.providerId].errors += 1;
    return acc;
  }, {});
  return { ...groups, providerUsage, providerErrors: Object.values(providerUsage).reduce((sum, item) => sum + item.errors, 0), costPerProvider: {} };
}

export async function getMarketplaceMetrics(days = 30) {
  const createdAt = dateRange(days);
  const [itemsCreated, itemsApproved, itemsRejected, sales, downloads, reviews, reports] = await Promise.all([
    safeCount('marketplaceItem', { where: { createdAt } }),
    safeCount('marketplaceItem', { where: { approvedAt: createdAt, status: 'approved' } }),
    safeCount('marketplaceItem', { where: { updatedAt: createdAt, status: 'rejected' } }),
    safeCount('marketplacePurchase', { where: { createdAt } }),
    safeCount('marketplaceDownload', { where: { createdAt } }),
    safeCount('marketplaceReview', { where: { createdAt } }),
    safeCount('marketplaceReport', { where: { createdAt } })
  ]);
  const topAssets = await prisma.marketplaceItem?.findMany({ orderBy: { trendingScore: 'desc' }, take: 10, select: { id: true, title: true, trendingScore: true, ownerId: true } }).catch(() => []) || [];
  return { itemsCreated, itemsApproved, itemsRejected, sales, downloads, reviews, reports, topCreators: [], topAssets };
}

export async function getCommunityMetrics(days = 30) {
  const createdAt = dateRange(days);
  return {
    posts: await safeCount('communityPost', { where: { createdAt } }),
    likes: await safeCount('communityLike', { where: { createdAt } }),
    comments: await safeCount('communityComment', { where: { createdAt } }),
    shares: await safeCount('communityShare', { where: { createdAt } }),
    reports: await safeCount('communityReport', { where: { createdAt } }),
    follows: await safeCount('communityFollow', { where: { createdAt } }),
    trendingPosts: [],
    activeCreators: []
  };
}

export async function getPerformanceMetrics(days = 7) {
  const createdAt = dateRange(days);
  return {
    apiResponseTime: await safeAvg('analyticsPerformance', 'durationMs', { createdAt, source: 'api' }),
    frontendLoadTime: await safeAvg('analyticsPerformance', 'durationMs', { createdAt, source: 'frontend' }),
    backendErrors: await safeCount('analyticsError', { where: { createdAt } }),
    queueLength: 0,
    redisStatus: 'unknown',
    databaseStatus: 'unknown',
    storageStatus: 'unknown',
    nginxStatus: 'external'
  };
}

export async function getErrorMetrics(days = 7) {
  const createdAt = dateRange(days);
  const errors = await prisma.analyticsError?.findMany({ where: { createdAt }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []) || [];
  return { totalErrors: errors.length, errors };
}

export async function createHealthSnapshot({ publicSnapshot = false } = {}) {
  const alerts = [];
  const databaseStarted = Date.now();
  let database = { status: 'ok', latencyMs: 0 };
  try {
    await prisma.$queryRaw`SELECT 1`;
    database.latencyMs = Date.now() - databaseStarted;
  } catch (error) {
    database = { status: 'down', error: error.code || 'database_error' };
    alerts.push({ type: 'database_down', severity: 'critical' });
  }

  let storage = { status: 'unknown' };
  try {
    const target = process.env.STORAGE_DIR || './storage';
    const stat = await fs.stat(target).catch(() => null);
    storage = { status: stat ? 'ok' : 'missing', path: target };
    if (!stat) alerts.push({ type: 'storage_missing', severity: 'warning' });
  } catch {
    storage = { status: 'warning' };
  }

  const providers = getAiProviderManager().list().map((provider) => ({ id: provider.id, category: provider.category, enabled: provider.enabled }));
  const status = alerts.some((alert) => alert.severity === 'critical') ? 'degraded' : 'ok';
  const snapshot = { status, database, redis: { status: process.env.REDIS_URL ? 'configured' : 'not_configured' }, queue: { status: 'configured', name: process.env.JOBS_QUEUE || 'popiplug:jobs' }, storage, providers, api: { uptimeSeconds: Math.round(process.uptime()) }, alerts, public: publicSnapshot };

  const saved = await prisma.systemHealthSnapshot?.create({ data: snapshot }).catch(() => null);
  if (alerts.length && enabled('ALERTS_ENABLED', 'false')) {
    await prisma.systemLog?.create({ data: { level: 'error', source: 'alerts', message: 'Monitoring alert generated', metadata: { alerts } } }).catch(() => null);
  }
  return saved || snapshot;
}

export async function getHealthMetrics() {
  const latest = await prisma.systemHealthSnapshot?.findFirst({ orderBy: { createdAt: 'desc' } }).catch(() => null);
  return { latest, current: await createHealthSnapshot({ publicSnapshot: false }) };
}

export async function getAnalyticsOverview(days = 30) {
  const [users, revenue, credits, aiUsage, marketplace, community, performance, errors, health] = await Promise.all([
    getUserMetrics(days), getRevenueMetrics(days), getCreditMetrics(days), getAiUsageMetrics(days), getMarketplaceMetrics(days), getCommunityMetrics(days), getPerformanceMetrics(7), getErrorMetrics(7), getHealthMetrics()
  ]);
  return { users, revenue, credits, aiUsage, marketplace, community, performance, errors: { totalErrors: errors.totalErrors }, health };
}

export async function generateDailySummary(date = new Date()) {
  const day = startOfDay(date);
  const metrics = await getAnalyticsOverview(1);
  return prisma.analyticsDailySummary?.upsert({ where: { date: day }, update: { metrics }, create: { date: day, metrics } });
}

export async function cleanupAnalyticsEvents() {
  const retentionDays = Number(process.env.ANALYTICS_RETENTION_DAYS || 365);
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  const delegates = ['analyticsEvent', 'analyticsPerformance', 'analyticsError', 'systemHealthSnapshot'];
  const result = {};
  for (const name of delegates) {
    if (model(name)?.deleteMany) result[name] = await prisma[name].deleteMany({ where: { createdAt: { lt: cutoff } } }).catch(() => ({ count: 0 }));
  }
  return result;
}

export function analyticsPerformanceMiddleware(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (!enabled('MONITORING_ENABLED')) return;
    const durationMs = Date.now() - startedAt;
    const shouldRecord = req.originalUrl?.startsWith('/api/') && (res.statusCode >= 400 || durationMs >= Number(process.env.ANALYTICS_SLOW_REQUEST_MS || 1000));
    if (!shouldRecord) return;
    prisma.analyticsPerformance?.create({ data: { source: 'api', path: req.route?.path || req.path, method: req.method, statusCode: res.statusCode, durationMs, userId: req.user?.id || null, metadata: { requestId: req.requestId || null } } }).catch(() => null);
    if (res.statusCode >= 500) {
      prisma.analyticsError?.create({ data: { source: 'api', statusCode: res.statusCode, message: 'HTTP error response', path: req.path, method: req.method, userId: req.user?.id || null, requestId: req.requestId || null } }).catch(() => null);
    }
  });
  next();
}
