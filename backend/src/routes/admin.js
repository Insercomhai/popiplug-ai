import express from 'express';
import { prisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { getAiProviderManager } from '../providers/index.js';
import { getJob, getJobMetrics, listJobs, retryJob, cancelJob } from '../services/job-engine.service.js';
import { getQueueStats } from '../services/queue.service.js';
import { getWorkerHealth } from '../services/worker-health.service.js';
import { pollProviderAsyncJob } from '../services/provider-async.service.js';
import { moderateMarketplaceItem } from '../services/marketplace.service.js';
import { adminListWorkflows } from '../services/workflow.service.js';
import { cancelWorkflowRun, retryWorkflowRun } from '../services/workflow-engine.service.js';
import { adjustUserCredits, getAdminAnalytics, getAdminOverview, listSettings, logAdminAction, publicAdminUser, requireAdminPermission, upsertSetting } from '../services/admin.service.js';
import { createAnnouncement, retryFailedEmails, sendAdminNotification } from '../services/notification.service.js';

const router = express.Router();

function model(name) {
  return prisma[name] || null;
}

function limit(req, fallback = 50) {
  return Math.min(Number(req.query.limit || fallback), 200);
}

function page(req) {
  return Math.max(Number(req.query.page || 1), 1);
}

function paginate(req) {
  const take = limit(req);
  return { take, skip: (page(req) - 1) * take };
}

router.use(requireAuth);

router.get('/overview', requireAdminPermission('overview.read'), async (req, res, next) => {
  try {
    res.json({ admin: publicAdminUser(req.admin), overview: await getAdminOverview() });
  } catch (error) { next(error); }
});

router.get('/users', requireAdminPermission('users.read'), async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const where = q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }, { username: { contains: q, mode: 'insensitive' } }] } : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, include: { userCredits: true, adminUser: { include: { role: true } } }, orderBy: { createdAt: 'desc' }, ...paginate(req) }),
      prisma.user.count({ where })
    ]);
    res.json({ items, total });
  } catch (error) { next(error); }
});

router.get('/users/:id', requireAdminPermission('users.read'), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id }, include: { userCredits: true, payments: { take: 20, orderBy: { createdAt: 'desc' } }, subscriptions: { take: 20, orderBy: { createdAt: 'desc' } }, authSessions: { take: 20, orderBy: { createdAt: 'desc' } }, devices: { take: 20, orderBy: { lastSeenAt: 'desc' } }, securityLogs: { take: 50, orderBy: { createdAt: 'desc' } }, adminUser: { include: { role: true } } } });
    if (!user) return res.status(404).json({ error: 'not_found', message: 'Usuario nao encontrado.' });
    res.json({ user });
  } catch (error) { next(error); }
});

router.put('/users/:id', requireAdminPermission('users.update'), async (req, res, next) => {
  try {
    const before = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ error: 'not_found', message: 'Usuario nao encontrado.' });
    const data = {};
    for (const key of ['name', 'username', 'plan', 'locale', 'timezone', 'theme']) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }
    if (req.body.emailVerified !== undefined) data.emailVerified = Boolean(req.body.emailVerified);
    const user = await prisma.user.update({ where: { id: req.params.id }, data });
    await logAdminAction(req, { actionType: 'admin.user.update', targetType: 'user', targetId: user.id, beforeValue: before, afterValue: data });
    res.json({ user });
  } catch (error) { next(error); }
});

router.post('/users/:id/ban', requireAdminPermission('users.ban'), async (req, res, next) => {
  try {
    const until = req.body.until ? new Date(req.body.until) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { lockedUntil: until } });
    await prisma.securityLog.create({ data: { userId: user.id, action: 'admin.user.banned', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, metadata: { reason: req.body.reason || null, until } } }).catch(() => null);
    await logAdminAction(req, { actionType: 'admin.user.ban', targetType: 'user', targetId: user.id, afterValue: { lockedUntil: until, reason: req.body.reason || null } });
    res.json({ user });
  } catch (error) { next(error); }
});

router.post('/users/:id/unban', requireAdminPermission('users.ban'), async (req, res, next) => {
  try {
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { lockedUntil: null, failedLoginAttempts: 0 } });
    await logAdminAction(req, { actionType: 'admin.user.unban', targetType: 'user', targetId: user.id });
    res.json({ user });
  } catch (error) { next(error); }
});

router.get('/payments', requireAdminPermission('payments.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.payment.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' }, ...paginate(req) }) });
  } catch (error) { next(error); }
});

router.get('/subscriptions', requireAdminPermission('subscriptions.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.subscription.findMany({ include: { user: true, plan: true }, orderBy: { createdAt: 'desc' }, ...paginate(req) }) });
  } catch (error) { next(error); }
});

router.get('/credits', requireAdminPermission('credits.read'), async (req, res, next) => {
  try {
    const [wallets, ledger] = await Promise.all([
      prisma.userCredits.findMany({ include: { user: true }, orderBy: { updatedAt: 'desc' }, ...paginate(req) }),
      prisma.creditLedger.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' }, take: 100 })
    ]);
    res.json({ wallets, ledger });
  } catch (error) { next(error); }
});

router.post('/credits/adjust', requireAdminPermission('credits.adjust'), async (req, res, next) => {
  try {
    const result = await adjustUserCredits({ userId: req.body.userId, amount: req.body.amount, reason: req.body.reason || 'admin_adjustment', metadata: req.body.metadata || {}, adminId: req.admin?.id || null });
    await logAdminAction(req, { actionType: 'admin.credits.adjust', targetType: 'user', targetId: req.body.userId, afterValue: { amount: req.body.amount, reason: req.body.reason || 'admin_adjustment' } });
    res.json(result);
  } catch (error) { next(error); }
});

router.get('/ai/providers', requireAdminPermission('ai.read'), async (req, res, next) => {
  try {
    const manager = getAiProviderManager();
    res.json({ providers: manager.list(), logs: manager.getLogs(100) });
  } catch (error) { next(error); }
});

router.put('/ai/providers/:id', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const provider = getAiProviderManager().configure(req.params.id, { enabled: req.body.enabled, priority: req.body.priority, weight: req.body.weight, timeoutMs: req.body.timeoutMs });
    const setting = await upsertSetting({ key: `ai.provider.${req.params.id}`, value: provider, updatedBy: req.admin?.id || null });
    await logAdminAction(req, { actionType: 'admin.ai.provider.update', targetType: 'ai_provider', targetId: req.params.id, afterValue: provider });
    res.json({ setting, provider });
  } catch (error) { next(error); }
});

router.get('/ai/models', requireAdminPermission('models.read'), async (req, res, next) => {
  try {
    const providers = getAiProviderManager().list();
    const models = providers.flatMap((provider) => (provider.capabilities || []).map((capability) => ({ id: `${provider.id}:${capability}`, providerId: provider.id, category: provider.category, capability, enabled: provider.enabled })));
    res.json({ models });
  } catch (error) { next(error); }
});

router.put('/ai/models/:id', requireAdminPermission('models.update'), async (req, res, next) => {
  try {
    const setting = await upsertSetting({ key: `ai.model.${req.params.id}`, value: { enabled: req.body.enabled, priority: req.body.priority, metadata: req.body.metadata || {} }, updatedBy: req.admin?.id || null });
    await logAdminAction(req, { actionType: 'admin.ai.model.update', targetType: 'ai_model', targetId: req.params.id, afterValue: setting.value });
    res.json({ setting });
  } catch (error) { next(error); }
});


router.get('/workflows', requireAdminPermission('workflows.read'), async (req, res, next) => {
  try {
    res.json(await adminListWorkflows({ query: req.query }));
  } catch (error) { next(error); }
});

router.post('/workflows/runs/:runId/retry', requireAdminPermission('workflows.update'), async (req, res, next) => {
  try {
    const run = await retryWorkflowRun(req.params.runId, { user: req.user, admin: true });
    await logAdminAction(req, { actionType: 'admin.workflow.run.retry', targetType: 'workflow_run', targetId: req.params.runId });
    res.status(202).json({ run });
  } catch (error) { next(error); }
});

router.post('/workflows/runs/:runId/cancel', requireAdminPermission('workflows.update'), async (req, res, next) => {
  try {
    const run = await cancelWorkflowRun(req.params.runId, { user: req.user, admin: true });
    await logAdminAction(req, { actionType: 'admin.workflow.run.cancel', targetType: 'workflow_run', targetId: req.params.runId });
    res.json({ run });
  } catch (error) { next(error); }
});
router.get('/marketplace/items', requireAdminPermission('marketplace.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.marketplaceItem.findMany({ include: { owner: true, category: true, reports: true, purchases: true }, orderBy: { createdAt: 'desc' }, ...paginate(req) }) });
  } catch (error) { next(error); }
});

router.post('/marketplace/items/:id/approve', requireAdminPermission('marketplace.moderate'), async (req, res, next) => {
  try {
    const item = await moderateMarketplaceItem({ itemId: req.params.id, action: 'approve' });
    await logAdminAction(req, { actionType: 'admin.marketplace.approve', targetType: 'marketplace_item', targetId: item.id });
    res.json({ item });
  } catch (error) { next(error); }
});

router.post('/marketplace/items/:id/reject', requireAdminPermission('marketplace.moderate'), async (req, res, next) => {
  try {
    const item = await moderateMarketplaceItem({ itemId: req.params.id, action: 'reject', reason: req.body.reason || null });
    await logAdminAction(req, { actionType: 'admin.marketplace.reject', targetType: 'marketplace_item', targetId: item.id, afterValue: { reason: req.body.reason || null } });
    res.json({ item });
  } catch (error) { next(error); }
});

router.get('/community/posts', requireAdminPermission('community.read'), async (req, res, next) => {
  try {
    if (!model('communityPost')) return res.json({ items: [], unavailable: true });
    res.json({ items: await prisma.communityPost.findMany({ orderBy: { createdAt: 'desc' }, ...paginate(req) }) });
  } catch (error) { next(error); }
});

router.post('/community/posts/:id/hide', requireAdminPermission('community.moderate'), async (req, res, next) => {
  try {
    if (!model('communityPost')) return res.status(501).json({ error: 'community_unavailable', message: 'Modulo community ainda nao possui modelo Prisma ativo.' });
    const post = await prisma.communityPost.update({ where: { id: req.params.id }, data: { status: 'hidden' } });
    await logAdminAction(req, { actionType: 'admin.community.hide', targetType: 'community_post', targetId: post.id });
    res.json({ post });
  } catch (error) { next(error); }
});

router.post('/community/posts/:id/restore', requireAdminPermission('community.moderate'), async (req, res, next) => {
  try {
    if (!model('communityPost')) return res.status(501).json({ error: 'community_unavailable', message: 'Modulo community ainda nao possui modelo Prisma ativo.' });
    const post = await prisma.communityPost.update({ where: { id: req.params.id }, data: { status: 'published' } });
    await logAdminAction(req, { actionType: 'admin.community.restore', targetType: 'community_post', targetId: post.id });
    res.json({ post });
  } catch (error) { next(error); }
});

router.get('/reports', requireAdminPermission('reports.read'), async (req, res, next) => {
  try {
    const marketplace = await prisma.marketplaceReport.findMany({ include: { item: true, user: true }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []);
    const community = model('communityReport') ? await prisma.communityReport.findMany({ orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []) : [];
    res.json({ items: [...marketplace.map((item) => ({ ...item, source: 'marketplace' })), ...community.map((item) => ({ ...item, source: 'community' }))] });
  } catch (error) { next(error); }
});

router.post('/reports/:id/resolve', requireAdminPermission('reports.resolve'), async (req, res, next) => {
  try {
    let report = await prisma.marketplaceReport.update({ where: { id: req.params.id }, data: { status: 'resolved' } }).catch(() => null);
    if (!report && model('communityReport')) report = await prisma.communityReport.update({ where: { id: req.params.id }, data: { status: 'resolved' } }).catch(() => null);
    if (!report) return res.status(404).json({ error: 'not_found', message: 'Report nao encontrado.' });
    await logAdminAction(req, { actionType: 'admin.report.resolve', targetType: 'report', targetId: req.params.id, afterValue: { resolution: req.body.resolution || null } });
    res.json({ report });
  } catch (error) { next(error); }
});

router.get('/logs', requireAdminPermission('logs.read'), async (req, res, next) => {
  try {
    const systemLogs = await prisma.systemLog?.findMany({ orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []);
    const securityLogs = await prisma.securityLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []);
    res.json({ systemLogs: systemLogs || [], securityLogs });
  } catch (error) { next(error); }
});

router.get('/audit', requireAdminPermission('audit.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.adminAuditLog?.findMany({ include: { admin: { include: { user: true, role: true } } }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []) || [] });
  } catch (error) { next(error); }
});

router.get('/analytics', requireAdminPermission('analytics.read'), async (req, res, next) => {
  try {
    res.json({ analytics: await getAdminAnalytics() });
  } catch (error) { next(error); }
});

router.get('/health', requireAdminPermission('health.read'), async (req, res, next) => {
  try {
    const dbStarted = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', dbLatencyMs: Date.now() - dbStarted, uptimeSeconds: Math.round(process.uptime()), memory: process.memoryUsage(), providers: getAiProviderManager().list() });
  } catch (error) { next(error); }
});

router.get('/settings', requireAdminPermission('settings.read'), async (req, res, next) => {
  try {
    res.json({ settings: await listSettings() });
  } catch (error) { next(error); }
});

router.put('/settings', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const setting = await upsertSetting({ key: req.body.key, value: req.body.value ?? {}, isPublic: req.body.public, updatedBy: req.admin?.id || null });
    await logAdminAction(req, { actionType: 'admin.setting.update', targetType: 'platform_setting', targetId: setting.key, afterValue: setting.value });
    res.json({ setting });
  } catch (error) { next(error); }
});

router.post('/notifications/send', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const result = await sendAdminNotification({ adminId: req.admin?.id || null, userIds: req.body.userIds || [], type: req.body.type || 'admin_announcement', title: req.body.title, body: req.body.body, channels: req.body.channels || ['in_app'] });
    await logAdminAction(req, { actionType: 'admin.notification.send', targetType: 'notification', targetId: null, afterValue: { sent: result.sent, type: req.body.type || 'admin_announcement' } });
    res.json(result);
  } catch (error) { next(error); }
});

router.get('/notifications/logs', requireAdminPermission('logs.read'), async (req, res, next) => {
  try {
    const [deliveries, notifications] = await Promise.all([
      prisma.notificationDeliveryLog.findMany({ include: { notification: true, user: true }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []),
      prisma.notification.findMany({ include: { owner: true }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => [])
    ]);
    res.json({ deliveries, notifications });
  } catch (error) { next(error); }
});

router.get('/email-logs', requireAdminPermission('logs.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.emailLog.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []) });
  } catch (error) { next(error); }
});

router.post('/email-logs/retry', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const result = await retryFailedEmails(req.body.limit || 25);
    await logAdminAction(req, { actionType: 'admin.email.retry', targetType: 'email_log', targetId: null, afterValue: result });
    res.json(result);
  } catch (error) { next(error); }
});

router.get('/announcements', requireAdminPermission('logs.read'), async (req, res, next) => {
  try {
    res.json({ items: await prisma.systemAnnouncement.findMany({ include: { author: { include: { user: true } } }, orderBy: { createdAt: 'desc' }, take: limit(req) }).catch(() => []) });
  } catch (error) { next(error); }
});

router.post('/announcements', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const announcement = await createAnnouncement({ adminId: req.admin?.id || null, title: req.body.title, body: req.body.body, audience: req.body.audience || 'all', severity: req.body.severity || 'info', status: req.body.status || 'draft', startsAt: req.body.startsAt || null, endsAt: req.body.endsAt || null });
    await logAdminAction(req, { actionType: 'admin.announcement.create', targetType: 'system_announcement', targetId: announcement.id, afterValue: announcement });
    res.json({ announcement });
  } catch (error) { next(error); }
});

router.put('/announcements/:id', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const before = await prisma.systemAnnouncement.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ error: 'not_found', message: 'Announcement not found.' });
    const data = {};
    for (const key of ['title', 'body', 'audience', 'severity', 'status']) if (req.body[key] !== undefined) data[key] = req.body[key];
    if (req.body.startsAt !== undefined) data.startsAt = req.body.startsAt ? new Date(req.body.startsAt) : null;
    if (req.body.endsAt !== undefined) data.endsAt = req.body.endsAt ? new Date(req.body.endsAt) : null;
    const announcement = await prisma.systemAnnouncement.update({ where: { id: req.params.id }, data });
    if (before.status !== 'published' && announcement.status === 'published') await sendAdminNotification({ adminId: req.admin?.id || null, type: 'admin_announcement', title: announcement.title, body: announcement.body, channels: ['in_app', 'email'] });
    await logAdminAction(req, { actionType: 'admin.announcement.update', targetType: 'system_announcement', targetId: announcement.id, beforeValue: before, afterValue: data });
    res.json({ announcement });
  } catch (error) { next(error); }
});

router.delete('/announcements/:id', requireAdminPermission('settings.update'), async (req, res, next) => {
  try {
    const announcement = await prisma.systemAnnouncement.update({ where: { id: req.params.id }, data: { status: 'deleted' } });
    await logAdminAction(req, { actionType: 'admin.announcement.delete', targetType: 'system_announcement', targetId: announcement.id });
    res.json({ announcement });
  } catch (error) { next(error); }
});

router.get('/jobs', requireAdminPermission('analytics.read'), async (req, res, next) => {
  try { res.json({ items: await listJobs({ query: req.query, admin: true }) }); } catch (error) { next(error); }
});

router.get('/jobs/:id', requireAdminPermission('analytics.read'), async (req, res, next) => {
  try { res.json({ job: await getJob(req.params.id, { admin: true }) }); } catch (error) { next(error); }
});

router.post('/jobs/:id/cancel', requireAdminPermission('ai.update'), async (req, res, next) => {
  try { res.json({ job: await cancelJob(req.params.id, { admin: true, reason: req.body.reason || 'cancelled_by_admin' }) }); } catch (error) { next(error); }
});

router.post('/jobs/:id/retry', requireAdminPermission('ai.update'), async (req, res, next) => {
  try { res.json(await retryJob(req.params.id, { admin: true, reason: req.body.reason || 'admin_retry' })); } catch (error) { next(error); }
});

router.get('/workers', requireAdminPermission('health.read'), async (req, res, next) => {
  try { res.json({ workers: await prisma.workerNode?.findMany({ orderBy: { heartbeatAt: 'desc' }, take: 100 }).catch(() => []) || [], health: await getWorkerHealth() }); } catch (error) { next(error); }
});

router.get('/queues', requireAdminPermission('health.read'), async (req, res, next) => {
  try { res.json({ queue: await getQueueStats(), metrics: await prisma.queueMetric?.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []) || [] }); } catch (error) { next(error); }
});


router.put('/providers/:id', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const provider = getAiProviderManager().configure(req.params.id, req.body || {});
    await logAdminAction(req, { actionType: 'admin.provider.update', targetType: 'provider', targetId: req.params.id, afterValue: provider });
    res.json({ provider });
  } catch (error) { next(error); }
});

router.post('/providers/:id/enable', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const provider = getAiProviderManager().configure(req.params.id, { enabled: true });
    await logAdminAction(req, { actionType: 'admin.provider.enable', targetType: 'provider', targetId: req.params.id, afterValue: provider });
    res.json({ provider });
  } catch (error) { next(error); }
});

router.post('/providers/:id/disable', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const provider = getAiProviderManager().configure(req.params.id, { enabled: false });
    await logAdminAction(req, { actionType: 'admin.provider.disable', targetType: 'provider', targetId: req.params.id, afterValue: provider });
    res.json({ provider });
  } catch (error) { next(error); }
});

router.post('/providers/:id/test', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const internal = getAiProviderManager().providers?.get?.(req.params.id);
    if (!internal) return res.status(404).json({ error: 'not_found' });
    const startedAt = Date.now();
    try {
      const result = await internal.execute({ operation: 'admin-provider-test', payload: { prompt: 'health check', wait: false }, signal: AbortSignal.timeout(Number(process.env.PROVIDER_TIMEOUT_SECONDS || 30) * 1000), context: { source: 'admin_provider_test' } });
      await logAdminAction(req, { actionType: 'admin.providers.test', targetType: 'provider', targetId: req.params.id, afterValue: { status: 'ok' } });
      res.json({ status: 'ok', provider: req.params.id, latencyMs: Date.now() - startedAt, result });
    } catch (error) {
      res.json({ status: 'error', provider: req.params.id, latencyMs: Date.now() - startedAt, error: { code: error.code || 'provider_test_failed', message: error.message } });
    }
  } catch (error) { next(error); }
});

router.post('/providers/jobs/:id/retry', requireAdminPermission('ai.update'), async (req, res, next) => {
  try {
    const job = await prisma.providerAsyncJob?.findUnique({ where: { id: req.params.id } }).catch(() => null);
    if (!job) return res.status(404).json({ error: 'not_found' });
    const result = await pollProviderAsyncJob(job);
    await logAdminAction(req, { actionType: 'admin.provider.async.retry', targetType: 'provider_async_job', targetId: job.id, afterValue: result });
    res.status(202).json(result);
  } catch (error) { next(error); }
});

router.get('/providers/webhooks', requireAdminPermission('ai.read'), async (req, res, next) => {
  try { res.json({ webhooks: await prisma.providerWebhookEvent?.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [] }); } catch (error) { next(error); }
});

router.get('/providers/polling', requireAdminPermission('ai.read'), async (req, res, next) => {
  try { res.json({ jobs: await prisma.providerAsyncJob?.findMany({ orderBy: { updatedAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [], attempts: await prisma.providerPollingAttempt?.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [] }); } catch (error) { next(error); }
});

router.get('/providers/jobs', requireAdminPermission('ai.read'), async (req, res, next) => {
  try { res.json({ jobs: await prisma.providerAsyncJob?.findMany({ orderBy: { updatedAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [] }); } catch (error) { next(error); }
});

router.get('/providers/errors', requireAdminPermission('ai.read'), async (req, res, next) => {
  try { res.json({ errors: await prisma.providerResultError?.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }).catch(() => []) || [] }); } catch (error) { next(error); }
});
router.get('/providers', requireAdminPermission('ai.read'), async (req, res, next) => {
  try { res.json({ providers: getAiProviderManager().list(), metrics: await prisma.providerMetric?.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []) || [] }); } catch (error) { next(error); }
});

router.get('/job-metrics', requireAdminPermission('analytics.read'), async (req, res, next) => {
  try { res.json({ metrics: await getJobMetrics() }); } catch (error) { next(error); }
});

router.get('/failures', requireAdminPermission('logs.read'), async (req, res, next) => {
  try { res.json({ failures: await prisma.jobFailure?.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { job: true } }).catch(() => []) || [] }); } catch (error) { next(error); }
});

export default router;










