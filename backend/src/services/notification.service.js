import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { sendTransactionalEmail } from './email.service.js';

export const NOTIFICATION_TYPES = [
  'job_started',
  'job_completed',
  'job_failed',
  'job_cancelled',
  'credits_low',
  'credits_purchased',
  'credits_refunded',
  'payment_successful',
  'payment_failed',
  'subscription_renewed',
  'subscription_canceled',
  'marketplace_purchase',
  'marketplace_sale',
  'marketplace_item_approved',
  'marketplace_item_rejected',
  'new_follower',
  'new_comment',
  'new_like',
  'security_login_alert',
  'password_changed',
  'two_factor_enabled',
  'admin_announcement'
];

const SECURITY_TYPES = new Set(['security_login_alert', 'password_changed', 'two_factor_enabled']);
const DEFAULT_CHANNELS = ['in_app'];

export function notificationsEnabled() {
  return String(process.env.NOTIFICATIONS_ENABLED || 'true') === 'true';
}

export function emailNotificationsEnabled() {
  return String(process.env.EMAIL_NOTIFICATIONS_ENABLED || 'false') === 'true';
}

export function realtimeNotificationsEnabled() {
  return String(process.env.REALTIME_NOTIFICATIONS_ENABLED || 'true') === 'true';
}

export function defaultNotificationPreferences() {
  return {
    inApp: true,
    email: true,
    jobEmails: true,
    billingEmails: true,
    marketplaceEmails: true,
    communityEmails: true,
    securityEmails: true,
    productUpdates: true,
    adminAnnouncements: true
  };
}

export function notificationCategory(type = '') {
  if (String(type).startsWith('job_')) return 'job';
  if (String(type).startsWith('credits_') || String(type).startsWith('payment_') || String(type).startsWith('subscription_')) return 'billing';
  if (String(type).startsWith('marketplace_')) return 'marketplace';
  if (['new_follower', 'new_comment', 'new_like'].includes(type)) return 'community';
  if (SECURITY_TYPES.has(type)) return 'security';
  if (type === 'admin_announcement') return 'announcement';
  return 'product';
}

export function shouldSendEmail(preferences = {}, type = '') {
  const prefs = { ...defaultNotificationPreferences(), ...(preferences || {}) };
  if (SECURITY_TYPES.has(type)) return true;
  if (!prefs.email) return false;
  const category = notificationCategory(type);
  if (category === 'job') return Boolean(prefs.jobEmails);
  if (category === 'billing') return Boolean(prefs.billingEmails);
  if (category === 'marketplace') return Boolean(prefs.marketplaceEmails);
  if (category === 'community') return Boolean(prefs.communityEmails);
  if (category === 'announcement') return Boolean(prefs.adminAnnouncements);
  return Boolean(prefs.productUpdates);
}

export function sanitizeTemplate(value = '') {
  return String(value)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .trim();
}

function hashAddress(address = '') {
  return crypto.createHash('sha256').update(String(address).toLowerCase().trim()).digest('hex');
}

function normalizeBoolean(value, fallback) {
  if (value === undefined) return fallback;
  return Boolean(value);
}

export async function getNotificationPreferences(userId) {
  const prefs = await prisma.notificationPreference?.upsert({
    where: { userId },
    update: {},
    create: { userId, ...defaultNotificationPreferences() }
  });
  return prefs || { userId, ...defaultNotificationPreferences() };
}

export async function updateNotificationPreferences(userId, input = {}) {
  const current = await getNotificationPreferences(userId);
  const data = {
    inApp: normalizeBoolean(input.inApp, current.inApp),
    email: normalizeBoolean(input.email, current.email),
    jobEmails: normalizeBoolean(input.jobEmails, current.jobEmails),
    billingEmails: normalizeBoolean(input.billingEmails, current.billingEmails),
    marketplaceEmails: normalizeBoolean(input.marketplaceEmails, current.marketplaceEmails),
    communityEmails: normalizeBoolean(input.communityEmails, current.communityEmails),
    securityEmails: true,
    productUpdates: normalizeBoolean(input.productUpdates, current.productUpdates),
    adminAnnouncements: normalizeBoolean(input.adminAnnouncements, current.adminAnnouncements)
  };
  return prisma.notificationPreference.upsert({ where: { userId }, update: data, create: { userId, ...data } });
}

export async function listNotifications(userId, query = {}) {
  const where = { ownerId: userId, archivedAt: null };
  if (query.unread === 'true') where.readAt = null;
  if (query.type) where.type = String(query.type);
  return prisma.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.min(Number(query.limit || 50), 100),
    skip: Math.max(Number(query.offset || 0), 0)
  });
}

export async function getUnreadCount(userId) {
  return prisma.notification.count({ where: { ownerId: userId, readAt: null, archivedAt: null } });
}

export async function markNotificationRead(userId, id) {
  return prisma.notification.updateMany({ where: { id, ownerId: userId }, data: { readAt: new Date() } });
}

export async function markAllNotificationsRead(userId) {
  return prisma.notification.updateMany({ where: { ownerId: userId, readAt: null }, data: { readAt: new Date() } });
}

export async function deleteNotification(userId, id) {
  return prisma.notification.updateMany({ where: { id, ownerId: userId }, data: { archivedAt: new Date() } });
}

export async function logDelivery({ notificationId = null, userId = null, channel, status, attempts = 0, provider = null, providerMessageId = null, error = null, metadata = {} }) {
  return prisma.notificationDeliveryLog?.create({ data: { notificationId, userId, channel, status, attempts, provider, providerMessageId, error, metadata } }).catch(() => null);
}

export async function logEmail({ userId = null, to, subject, templateCode = null, status, attempts = 0, provider = null, error = null, metadata = {} }) {
  return prisma.emailLog?.create({ data: { userId, toHash: hashAddress(to), subject: String(subject || '').slice(0, 240), templateCode, status, attempts, provider, error, metadata } }).catch(() => null);
}

export async function sendNotificationEmail(notification, user, preferences) {
  if (!emailNotificationsEnabled()) return { sent: false, provider: 'disabled' };
  if (!user?.email || !shouldSendEmail(preferences, notification.type)) return { sent: false, provider: 'preferences' };

  const subject = notification.title || 'PopiPlug AI notification';
  const text = notification.body || subject;
  const html = `<p>${sanitizeTemplate(text)}</p>`;
  const result = await sendTransactionalEmail({ to: user.email, subject, text, html });
  await logEmail({ userId: user.id, to: user.email, subject, templateCode: notification.type, status: result.sent ? 'sent' : 'skipped', provider: result.provider, error: result.message || null, metadata: { notificationId: notification.id } });
  return result;
}

export async function createNotification({ userId, type, title, body, data = {}, priority = 'normal', channels = DEFAULT_CHANNELS, expiresAt = null }) {
  if (!notificationsEnabled() || !userId) return null;
  if (!NOTIFICATION_TYPES.includes(type)) throw Object.assign(new Error('Invalid notification type.'), { statusCode: 400, code: 'invalid_notification_type' });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true } });
  if (!user) return null;
  const preferences = await getNotificationPreferences(userId);
  const sanitizedTitle = sanitizeTemplate(title || type.replaceAll('_', ' ')).slice(0, 180);
  const sanitizedBody = sanitizeTemplate(body || '').slice(0, 2000);

  const notification = await prisma.notification.create({
    data: {
      ownerId: userId,
      type,
      title: sanitizedTitle,
      body: sanitizedBody,
      data,
      priority,
      channel: channels.join(','),
      expiresAt: expiresAt ? new Date(expiresAt) : null
    }
  });

  if (channels.includes('in_app')) await logDelivery({ notificationId: notification.id, userId, channel: 'in_app', status: 'stored' });
  if (channels.includes('email')) {
    const emailResult = await sendNotificationEmail(notification, user, preferences).catch((error) => ({ sent: false, provider: 'email_service', message: error.message }));
    await logDelivery({ notificationId: notification.id, userId, channel: 'email', status: emailResult.sent ? 'sent' : 'skipped', provider: emailResult.provider, error: emailResult.message || null, attempts: 1 });
  }
  return notification;
}

export async function emitJobNotification(job, eventType, payload = {}) {
  if (!job?.userId) return null;
  const map = {
    'job.started': ['job_started', 'Job started', `Your ${job.type} job has started.`],
    'job.completed': ['job_completed', 'Job completed', `Your ${job.type} job is ready.`],
    'job.failed': ['job_failed', 'Job failed', `Your ${job.type} job failed.`],
    'job.cancelled': ['job_cancelled', 'Job cancelled', `Your ${job.type} job was cancelled.`],
    'job.refunded': ['credits_refunded', 'Credits refunded', 'Credits reserved for this job were refunded.']
  };
  const item = map[eventType];
  if (!item) return null;
  return createNotification({ userId: job.userId, type: item[0], title: item[1], body: item[2], data: { jobId: job.id, status: job.status, ...payload }, channels: ['in_app', 'email'] }).catch(() => null);
}

export async function sendAdminNotification({ adminId = null, userIds = [], type = 'admin_announcement', title, body, channels = DEFAULT_CHANNELS }) {
  const ids = Array.isArray(userIds) ? userIds.filter(Boolean) : [];
  const users = ids.length ? ids : (await prisma.user.findMany({ where: { deletedAt: null }, select: { id: true }, take: 1000 })).map((user) => user.id);
  const created = [];
  for (const userId of users) {
    const item = await createNotification({ userId, type, title, body, data: { adminId }, priority: type === 'admin_announcement' ? 'high' : 'normal', channels }).catch(() => null);
    if (item) created.push(item.id);
  }
  return { sent: created.length, notificationIds: created };
}

export async function createAnnouncement({ adminId = null, title, body, audience = 'all', severity = 'info', status = 'draft', startsAt = null, endsAt = null }) {
  if (String(process.env.ANNOUNCEMENTS_ENABLED || 'true') !== 'true') throw Object.assign(new Error('Announcements are disabled.'), { statusCode: 403 });
  const announcement = await prisma.systemAnnouncement.create({
    data: { authorId: adminId, title: sanitizeTemplate(title), body: sanitizeTemplate(body), audience, severity, status, startsAt: startsAt ? new Date(startsAt) : null, endsAt: endsAt ? new Date(endsAt) : null }
  });
  if (status === 'published') {
    await sendAdminNotification({ adminId, type: 'admin_announcement', title: announcement.title, body: announcement.body, channels: ['in_app', 'email'] });
  }
  return announcement;
}

export async function retryFailedEmails(limit = 25) {
  const attempts = Number(process.env.EMAIL_RETRY_ATTEMPTS || 3);
  const logs = await prisma.emailLog?.findMany({ where: { status: 'failed', attempts: { lt: attempts } }, orderBy: { createdAt: 'asc' }, take: Math.min(Number(limit), 100) }).catch(() => []) || [];
  return { retried: logs.length, attempts };
}
