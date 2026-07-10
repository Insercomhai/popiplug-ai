import { prisma } from '../db/prisma.js';
import { getAiProviderManager } from '../providers/index.js';

export const ADMIN_ROLES = [
  { code: 'owner', name: 'Owner', permissions: ['*'] },
  { code: 'super_admin', name: 'Super Admin', permissions: ['*'] },
  { code: 'admin', name: 'Admin', permissions: ['overview.read', 'users.*', 'credits.*', 'payments.read', 'subscriptions.read', 'ai.*', 'marketplace.*', 'workflows.*', 'community.*', 'reports.*', 'logs.read', 'audit.read', 'analytics.read', 'health.read', 'settings.read'] },
  { code: 'moderator', name: 'Moderator', permissions: ['overview.read', 'marketplace.moderate', 'community.moderate', 'reports.*', 'logs.read'] },
  { code: 'support', name: 'Support', permissions: ['overview.read', 'users.read', 'sessions.read', 'devices.read', 'logs.read', 'audit.read'] },
  { code: 'finance', name: 'Finance', permissions: ['overview.read', 'payments.read', 'subscriptions.read', 'credits.*', 'analytics.read'] },
  { code: 'developer', name: 'Developer', permissions: ['overview.read', 'ai.*', 'models.*', 'logs.read', 'health.read', 'settings.read'] }
];

export function roleHasPermission(permissions = [], permission = '') {
  if (!permission) return false;
  return permissions.includes('*') || permissions.includes(permission) || permissions.some((item) => item.endsWith('.*') && permission.startsWith(item.slice(0, -1)));
}

function adminEmails() {
  return String(process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
}

function ipAllowed(ip) {
  const allowlist = String(process.env.ADMIN_IP_ALLOWLIST || '').split(',').map((item) => item.trim()).filter(Boolean);
  return !allowlist.length || allowlist.includes(ip) || allowlist.includes(String(ip || '').replace('::ffff:', ''));
}

function parseSessionExpires() {
  const raw = String(process.env.ADMIN_SESSION_EXPIRES || '8h');
  const value = Number.parseInt(raw, 10) || 8;
  if (raw.endsWith('d')) return value * 24 * 60 * 60 * 1000;
  if (raw.endsWith('m')) return value * 60 * 1000;
  return value * 60 * 60 * 1000;
}

function model(name) {
  return prisma[name] || null;
}

export async function ensureAdminRoles() {
  if (!model('adminRole')) return [];
  return Promise.all(ADMIN_ROLES.map((role) => prisma.adminRole.upsert({
    where: { code: role.code },
    update: { name: role.name, permissions: role.permissions },
    create: { code: role.code, name: role.name, permissions: role.permissions }
  })));
}

export async function getAdminContext(req) {
  if (!req.user) throw Object.assign(new Error('Login necessario.'), { statusCode: 401, code: 'unauthorized' });
  if (!ipAllowed(req.ip)) throw Object.assign(new Error('IP nao autorizado para admin.'), { statusCode: 403, code: 'admin_ip_blocked' });

  await ensureAdminRoles();
  const email = String(req.user.email || '').toLowerCase();
  const allowlisted = adminEmails().includes(email);
  let admin = await prisma.adminUser?.findUnique({ where: { userId: req.user.id }, include: { role: true } }).catch(() => null);

  if (!admin && allowlisted && model('adminRole')) {
    const roleCode = email === adminEmails()[0] ? 'owner' : 'super_admin';
    const role = await prisma.adminRole.findUnique({ where: { code: roleCode } });
    if (role) {
      admin = await prisma.adminUser.create({ data: { userId: req.user.id, roleId: role.id, status: 'active', lastLoginAt: new Date() }, include: { role: true } });
    }
  }

  if (!admin && allowlisted) {
    return { id: null, user: req.user, role: { code: 'owner', permissions: ['*'] }, permissions: ['*'], allowlisted };
  }
  if (!admin || admin.status !== 'active') throw Object.assign(new Error('Acesso admin necessario.'), { statusCode: 403, code: 'admin_required' });
  if (String(process.env.ADMIN_REQUIRE_2FA || 'false') === 'true') {
    const twoFactor = await prisma.twoFactor.findUnique({ where: { userId: req.user.id } }).catch(() => null);
    if (!twoFactor?.enabled) throw Object.assign(new Error('2FA obrigatorio para admin.'), { statusCode: 403, code: 'admin_2fa_required' });
  }

  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } }).catch(() => null);
  await prisma.adminSession.create({ data: { adminId: admin.id, ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, expiresAt: new Date(Date.now() + parseSessionExpires()) } }).catch(() => null);
  return { ...admin, user: req.user, permissions: admin.permissions || admin.role.permissions || [] };
}

export function requireAdminPermission(permission) {
  return async (req, res, next) => {
    try {
      const admin = await getAdminContext(req);
      if (!roleHasPermission(admin.permissions, permission)) {
        return res.status(403).json({ error: 'forbidden', message: 'Permissao admin insuficiente.' });
      }
      req.admin = admin;
      next();
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.code || 'admin_error', message: error.message });
    }
  };
}

export async function logAdminAction(req, action) {
  const payload = {
    adminId: req.admin?.id || null,
    actionType: action.actionType,
    targetType: action.targetType || null,
    targetId: action.targetId || null,
    beforeValue: action.beforeValue || undefined,
    afterValue: action.afterValue || undefined,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || null
  };
  await prisma.adminAuditLog?.create({ data: payload }).catch(() => null);
  await prisma.systemLog?.create({ data: { level: 'info', source: 'admin', message: action.actionType, metadata: payload } }).catch(() => null);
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

export async function getAdminOverview() {
  const [users, activeUsers, payments, revenue, creditsSold, creditsUsed, jobs, failedJobs, marketplaceItems, marketplaceSales, communityPosts, reports, systemErrors] = await Promise.all([
    safeCount('user'),
    safeCount('user', { where: { deletedAt: null } }),
    safeCount('payment'),
    safeSum('payment', 'amount', { status: { in: ['paid', 'succeeded', 'completed'] } }),
    safeSum('payment', 'credits', { status: { in: ['paid', 'succeeded', 'completed'] } }),
    safeSum('creditLedger', 'amount', { amount: { lt: 0 } }).then((value) => Math.abs(value)),
    safeCount('job'),
    safeCount('job', { where: { status: 'failed' } }),
    safeCount('marketplaceItem'),
    safeCount('marketplacePurchase'),
    safeCount('communityPost'),
    safeCount('marketplaceReport', { where: { status: 'open' } }),
    safeCount('systemLog', { where: { level: 'error' } })
  ]);

  return { users, activeUsers, payments, revenue, creditsSold, creditsUsed, jobs, failedJobs, marketplaceItems, marketplaceSales, communityPosts, reports, systemErrors };
}

export async function getAdminAnalytics() {
  const overview = await getAdminOverview();
  const providerLogs = getAiProviderManager().getLogs(100);
  return {
    ...overview,
    aiProviderSuccess: providerLogs.filter((log) => log.status === 'success').length,
    aiProviderErrors: providerLogs.filter((log) => log.status === 'error').length,
    generatedAt: new Date().toISOString()
  };
}

export async function adjustUserCredits({ userId, amount, reason = 'admin_adjustment', metadata = {}, adminId = null }) {
  const value = Number(amount || 0);
  if (!Number.isFinite(value) || value === 0) throw Object.assign(new Error('Valor de creditos invalido.'), { statusCode: 400 });

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw Object.assign(new Error('Usuario nao encontrado.'), { statusCode: 404 });
    const wallet = await tx.userCredits.upsert({
      where: { userId },
      update: {},
      create: { userId, balance: Math.max(0, user.credits || 0), lifetimeEarned: Math.max(0, user.credits || 0) }
    });
    const nextBalance = wallet.balance + value;
    if (nextBalance < wallet.reserved) throw Object.assign(new Error('Ajuste deixaria saldo abaixo do reservado.'), { statusCode: 400 });
    const updated = await tx.userCredits.update({
      where: { userId },
      data: {
        balance: nextBalance,
        lifetimeEarned: value > 0 ? { increment: value } : undefined,
        lifetimeSpent: value < 0 ? { increment: Math.abs(value) } : undefined
      }
    });
    await tx.user.update({ where: { id: userId }, data: { credits: updated.balance } });
    const ledger = await tx.creditLedger.create({ data: { userId, amount: value, balance: updated.balance, reason, metadata: { ...metadata, adminId } } });
    return { wallet: updated, ledger };
  });
}

export async function listSettings() {
  if (!model('platformSetting')) return [];
  return prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
}

export async function upsertSetting({ key, value, isPublic = false, updatedBy = null }) {
  return prisma.platformSetting.upsert({
    where: { key },
    update: { value, public: Boolean(isPublic), updatedBy },
    create: { key, value, public: Boolean(isPublic), updatedBy }
  });
}

export function publicAdminUser(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    status: admin.status,
    role: admin.role?.code || null,
    permissions: admin.permissions || admin.role?.permissions || [],
    user: admin.user ? { id: admin.user.id, email: admin.user.email, name: admin.user.name } : undefined
  };
}

