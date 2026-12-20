import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { hashPassword, publicUser, verifyPassword } from '../middleware/auth.js';
import { accessTokenSeconds, createJwt, hashToken, randomToken, refreshTokenSeconds, verifyJwt } from './token.service.js';
import { sendTransactionalEmail } from './email.service.js';
import { generateTotpSecret, otpauthUrl, verifyTotp } from './totp.service.js';

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const oauthProviders = new Set(['google', 'apple', 'facebook', 'github', 'microsoft']);

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function parseDevice(userAgent = '') {
  const ua = String(userAgent || '');
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Unknown';
  const os = /Windows/i.test(ua) ? 'Windows' : /Mac OS|Macintosh/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Linux/i.test(ua) ? 'Linux' : 'Unknown';
  return { browser, os };
}

function clientInfo(req) {
  const parsed = parseDevice(req.headers['user-agent'] || '');
  return {
    ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
    userAgent: req.headers['user-agent'] || null,
    fingerprint: req.headers['x-device-id'] || hashToken(`${req.headers['user-agent'] || ''}:${req.ip || ''}`).slice(0, 32),
    browser: parsed.browser,
    os: parsed.os,
    country: req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || null
  };
}
function expiresDate(seconds) {
  return new Date(Date.now() + seconds * 1000);
}

async function logSecurity(tx, { userId = null, email = null, action, status = null, reason = null, req = null, metadata = {} }) {
  const info = req ? clientInfo(req) : {};
  await tx.securityLog.create({ data: { userId, action, ipAddress: info.ipAddress, userAgent: info.userAgent, metadata } }).catch(() => null);
  if (status) {
    await tx.loginHistory.create({ data: { userId, email, status, reason, ipAddress: info.ipAddress, userAgent: info.userAgent, deviceId: info.fingerprint } }).catch(() => null);
  }
}

async function createTokens(tx, { user, req, rememberMe = false }) {
  const info = clientInfo(req);
  const familyId = crypto.randomUUID();
  const refreshTtl = refreshTokenSeconds(rememberMe);
  const refreshExpires = expiresDate(refreshTtl);

  const device = await tx.device.upsert({
    where: { userId_fingerprint: { userId: user.id, fingerprint: info.fingerprint } },
    update: { userAgent: info.userAgent, ipAddress: info.ipAddress, browser: info.browser, os: info.os, country: info.country, status: 'active', lastSeenAt: new Date() },
    create: { userId: user.id, fingerprint: info.fingerprint, userAgent: info.userAgent, ipAddress: info.ipAddress, browser: info.browser, os: info.os, country: info.country, status: 'active', label: `${info.browser} on ${info.os}` }
  });

  const session = await tx.authSession.create({
    data: { userId: user.id, deviceId: device.id, userAgent: info.userAgent, ipAddress: info.ipAddress, rememberMe, expiresAt: refreshExpires }
  });

  const refreshToken = createJwt({ sub: user.id, email: user.email, sid: session.id, fam: familyId }, { kind: 'refresh', expiresIn: refreshTtl });
  const refresh = await tx.refreshToken.create({
    data: { userId: user.id, sessionId: session.id, tokenHash: hashToken(refreshToken), familyId, expiresAt: refreshExpires }
  });

  await tx.authSession.update({ where: { id: session.id }, data: { refreshTokenId: refresh.id } });

  const accessToken = createJwt({ sub: user.id, email: user.email, sid: session.id }, { kind: 'access', expiresIn: accessTokenSeconds() });
  return { accessToken, refreshToken, session, refresh, expiresIn: accessTokenSeconds() };
}

export async function createEmailVerification(user, req) {
  const token = randomToken(32);
  await prisma.emailVerification.create({
    data: { userId: user.id, email: user.email, tokenHash: hashToken(token), expiresAt: expiresDate(86400) }
  });
  const url = `${process.env.NEXT_PUBLIC_AUTH_URL || process.env.AUTH_BASE_URL || 'https://auth.popiplug.com'}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;
  const email = await sendTransactionalEmail({ to: user.email, subject: 'Verifique seu e-mail PopiPlug AI', text: `Verifique sua conta: ${url}` });
  await prisma.securityLog.create({ data: { userId: user.id, action: 'email.verification.created', ipAddress: req?.ip || null, userAgent: req?.headers?.['user-agent'] || null, metadata: { sent: email.sent } } }).catch(() => null);
  return { token, email };
}

export async function registerUser(req) {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const name = String(req.body.name || '').trim() || null;
  if (!emailPattern.test(email)) throw Object.assign(new Error('Informe um e-mail valido.'), { statusCode: 400, code: 'invalid_email' });
  if (password.length < 8) throw Object.assign(new Error('A senha precisa ter pelo menos 8 caracteres.'), { statusCode: 400, code: 'weak_password' });

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { email, name, passwordHash: await hashPassword(password) } });
    await logSecurity(tx, { userId: user.id, email, action: 'auth.register', status: 'success', req });
    const tokens = await createTokens(tx, { user, req, rememberMe: Boolean(req.body.rememberMe) });
    return { user, tokens };
  }).then(async (result) => {
    await createEmailVerification(result.user, req).catch(() => null);
    return result;
  });
}

export async function loginUser(req) {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const user = await prisma.user.findUnique({ where: { email }, include: { twoFactor: true } });
  if (!user) {
    await prisma.loginHistory.create({ data: { email, status: 'failed', reason: 'not_found', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
    throw Object.assign(new Error('E-mail ou senha incorretos.'), { statusCode: 401, code: 'invalid_credentials' });
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) throw Object.assign(new Error('Conta temporariamente bloqueada por tentativas excessivas.'), { statusCode: 423, code: 'account_locked' });
  if (!(await verifyPassword(password, user.passwordHash))) {
    const attempts = user.failedLoginAttempts + 1;
    await prisma.user.update({ where: { id: user.id }, data: { failedLoginAttempts: attempts, lockedUntil: attempts >= 5 ? expiresDate(900) : null } });
    await prisma.loginHistory.create({ data: { userId: user.id, email, status: 'failed', reason: 'invalid_password', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
    throw Object.assign(new Error(attempts >= 3 ? 'Credenciais invalidas. CAPTCHA recomendado nas proximas tentativas.' : 'E-mail ou senha incorretos.'), { statusCode: 401, code: attempts >= 3 ? 'captcha_required' : 'invalid_credentials' });
  }
  if (user.twoFactor?.enabled && !verifyTotp(user.twoFactor.secretHash, req.body.twoFactorCode)) {
    throw Object.assign(new Error('Codigo 2FA necessario ou invalido.'), { statusCode: 401, code: 'two_factor_required' });
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() } });
    await logSecurity(tx, { userId: user.id, email, action: 'auth.login', status: 'success', req, metadata: { suspicious: false } });
    const tokens = await createTokens(tx, { user: updated, req, rememberMe: Boolean(req.body.rememberMe) });
    return { user: updated, tokens };
  });
}

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1) || null;
}
export async function refreshSession(req) {
  const token = String(req.body.refreshToken || readCookie(req, 'popiplug_refresh_token') || '').trim();
  const payload = verifyJwt(token, 'refresh');
  const tokenHash = hashToken(token);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } });
  if (!payload || !existing || existing.revokedAt || existing.expiresAt < new Date()) throw Object.assign(new Error('Refresh token invalido.'), { statusCode: 401, code: 'invalid_refresh_token' });

  return prisma.$transaction(async (tx) => {
    const secondsLeft = Math.max(60, Math.floor((existing.expiresAt.getTime() - Date.now()) / 1000));
    const nextRefresh = createJwt({ sub: existing.user.id, email: existing.user.email, sid: existing.sessionId, fam: existing.familyId }, { kind: 'refresh', expiresIn: secondsLeft });
    const refreshExpires = existing.expiresAt;
    const next = await tx.refreshToken.create({ data: { userId: existing.userId, sessionId: existing.sessionId, tokenHash: hashToken(nextRefresh), familyId: existing.familyId, expiresAt: refreshExpires } });
    await tx.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date(), replacedBy: next.id } });
    if (existing.sessionId) await tx.authSession.update({ where: { id: existing.sessionId }, data: { refreshTokenId: next.id, lastActiveAt: new Date() } });
    await logSecurity(tx, { userId: existing.userId, action: 'auth.refresh', req });
    const accessToken = createJwt({ sub: existing.user.id, email: existing.user.email, sid: existing.sessionId }, { kind: 'access', expiresIn: accessTokenSeconds() });
    return { accessToken, refreshToken: nextRefresh, expiresIn: accessTokenSeconds(), user: existing.user };
  });
}

export async function logoutSession(req) {
  const refreshToken = String(req.body.refreshToken || '').trim();
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (req.auth?.sessionId) await tx.authSession.update({ where: { id: req.auth.sessionId }, data: { revokedAt: now } }).catch(() => null);
    if (refreshToken) await tx.refreshToken.update({ where: { tokenHash: hashToken(refreshToken) }, data: { revokedAt: now } }).catch(() => null);
    if (req.auth?.token) await tx.tokenBlacklist.create({ data: { tokenHash: hashToken(req.auth.token), reason: 'logout', expiresAt: expiresDate(accessTokenSeconds()) } }).catch(() => null);
    await logSecurity(tx, { userId: req.user?.id || null, action: 'auth.logout', req });
  });
}

export async function logoutAllSessions(req) {
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.authSession.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: now } });
    await tx.refreshToken.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: now } });
    await logSecurity(tx, { userId: req.user.id, action: 'auth.logout_all', req });
  });
}

export async function forgotPassword(req) {
  const email = normalizeEmail(req.body.email);
  if (!emailPattern.test(email)) throw Object.assign(new Error('Informe um e-mail valido.'), { statusCode: 400, code: 'invalid_email' });
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomToken(32);
    await prisma.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: expiresDate(3600) } });
    const url = `${process.env.NEXT_PUBLIC_AUTH_URL || process.env.AUTH_BASE_URL || 'https://auth.popiplug.com'}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
    await sendTransactionalEmail({ to: email, subject: 'Redefinir senha PopiPlug AI', text: `Redefina sua senha: ${url}` });
    await prisma.securityLog.create({ data: { userId: user.id, action: 'auth.password_reset.requested', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
    return { token: process.env.NODE_ENV === 'production' ? undefined : token };
  }
  return {};
}

export async function resetPassword(req) {
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || req.body.newPassword || '');
  if (!token) throw Object.assign(new Error('Token de recuperacao ausente.'), { statusCode: 400, code: 'missing_token' });
  if (password.length < 8) throw Object.assign(new Error('A senha precisa ter pelo menos 8 caracteres.'), { statusCode: 400, code: 'weak_password' });
  const reset = await prisma.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) throw Object.assign(new Error('Token invalido ou expirado.'), { statusCode: 400, code: 'invalid_token' });
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash: await hashPassword(password), failedLoginAttempts: 0, lockedUntil: null } });
    await tx.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } });
    await tx.refreshToken.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await tx.authSession.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await logSecurity(tx, { userId: reset.userId, action: 'auth.password_reset.completed', req });
  });
}

export async function verifyEmail(req) {
  const token = String(req.body.token || '').trim();
  const verification = await prisma.emailVerification.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!verification || verification.usedAt || verification.expiresAt < new Date()) throw Object.assign(new Error('Token de verificacao invalido ou expirado.'), { statusCode: 400, code: 'invalid_token' });
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: verification.userId }, data: { emailVerified: true } });
    await tx.emailVerification.update({ where: { id: verification.id }, data: { usedAt: new Date() } });
    await logSecurity(tx, { userId: verification.userId, action: 'auth.email_verified', req });
  });
}

export async function setupTwoFactor(req) {
  const secret = generateTotpSecret();
  const recoveryCodes = Array.from({ length: 8 }, () => randomToken(6));
  await prisma.twoFactor.upsert({ where: { userId: req.user.id }, update: { secretHash: secret, recoveryCodes, enabled: false }, create: { userId: req.user.id, secretHash: secret, recoveryCodes, enabled: false } });
  return { secret, recoveryCodes, otpauthUrl: otpauthUrl({ email: req.user.email, secret }) };
}

export async function verifyTwoFactor(req) {
  const record = await prisma.twoFactor.findUnique({ where: { userId: req.user.id } });
  if (!record?.secretHash || !verifyTotp(record.secretHash, req.body.code)) throw Object.assign(new Error('Codigo 2FA invalido.'), { statusCode: 400, code: 'invalid_2fa_code' });
  return prisma.twoFactor.update({ where: { userId: req.user.id }, data: { enabled: true, verifiedAt: new Date() } });
}

export function oauthConfigured(provider) {
  const key = provider.toUpperCase();
  return oauthProviders.has(provider) && Boolean(process.env[`${key}_CLIENT_ID`] && process.env[`${key}_CLIENT_SECRET`]);
}

export function oauthAuthorization(provider) {
  if (!oauthProviders.has(provider)) throw Object.assign(new Error('Provedor OAuth nao suportado.'), { statusCode: 404, code: 'oauth_provider_not_found' });
  if (!oauthConfigured(provider)) throw Object.assign(new Error(`Login com ${provider} esta preparado, mas as credenciais OAuth ainda nao foram configuradas no ambiente.`), { statusCode: 501, code: 'oauth_not_configured' });
  return { provider, authorizationUrl: `${process.env.AUTH_BASE_URL || 'https://auth.popiplug.com'}/oauth/${provider}/authorize` };
}

export function authResponse(result) {
  return {
    token: result.tokens.accessToken,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
    expiresIn: result.tokens.expiresIn,
    user: publicUser(result.user),
    emailVerificationRequired: !result.user.emailVerified
  };
}
export function setAuthCookies(res, { accessToken, refreshToken }) {
  const secure = process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAMESITE || 'Lax';
  const domain = process.env.AUTH_COOKIE_DOMAIN || undefined;
  const base = { httpOnly: true, secure, sameSite, domain, path: '/' };
  res.cookie('popiplug_access_token', accessToken, { ...base, maxAge: accessTokenSeconds() * 1000 });
  res.cookie('popiplug_refresh_token', refreshToken, { ...base, maxAge: refreshTokenSeconds(true) * 1000 });
  res.cookie('popiplug_csrf', randomToken(24), { secure, sameSite, domain, path: '/', maxAge: refreshTokenSeconds(true) * 1000 });
}

export function clearAuthCookies(res) {
  const secure = process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAMESITE || 'Lax';
  const domain = process.env.AUTH_COOKIE_DOMAIN || undefined;
  const base = { httpOnly: true, secure, sameSite, domain, path: '/' };
  res.clearCookie('popiplug_access_token', base);
  res.clearCookie('popiplug_refresh_token', base);
  res.clearCookie('popiplug_csrf', { secure, sameSite, domain, path: '/' });
}

export async function changeEmail(req) {
  const nextEmail = normalizeEmail(req.body.email || req.body.newEmail);
  const password = String(req.body.password || '');
  if (!emailPattern.test(nextEmail)) throw Object.assign(new Error('Informe um e-mail valido.'), { statusCode: 400, code: 'invalid_email' });
  if (!(await verifyPassword(password, req.user.passwordHash))) throw Object.assign(new Error('Senha atual incorreta.'), { statusCode: 401, code: 'invalid_current_password' });
  const user = await prisma.user.update({ where: { id: req.user.id }, data: { email: nextEmail, emailVerified: false } });
  await createEmailVerification(user, req).catch(() => null);
  await prisma.securityLog.create({ data: { userId: user.id, action: 'account.email.changed', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, metadata: { email: nextEmail } } }).catch(() => null);
  return user;
}

export async function deleteAccount(req) {
  const password = String(req.body.password || '');
  if (!(await verifyPassword(password, req.user.passwordHash))) throw Object.assign(new Error('Senha atual incorreta.'), { statusCode: 401, code: 'invalid_current_password' });
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: req.user.id }, data: { deletedAt: new Date(), email: `deleted-${req.user.id}@popiplug.local`, passwordHash: null } });
    await tx.authSession.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await tx.refreshToken.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await logSecurity(tx, { userId: req.user.id, action: 'account.deleted', req });
  });
}

export async function disableTwoFactor(req) {
  const password = String(req.body.password || '');
  if (!(await verifyPassword(password, req.user.passwordHash))) throw Object.assign(new Error('Senha atual incorreta.'), { statusCode: 401, code: 'invalid_current_password' });
  const twoFactor = await prisma.twoFactor.update({ where: { userId: req.user.id }, data: { enabled: false, verifiedAt: null } });
  await prisma.securityLog.create({ data: { userId: req.user.id, action: 'auth.2fa.disabled', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
  return twoFactor;
}

export async function listDevices(userId) {
  return prisma.device.findMany({ where: { userId }, orderBy: { lastSeenAt: 'desc' }, take: 100 });
}

export async function removeDevice(req, deviceId) {
  await prisma.$transaction(async (tx) => {
    await tx.device.updateMany({ where: { id: deviceId, userId: req.user.id }, data: { status: 'removed' } });
    await tx.authSession.updateMany({ where: { userId: req.user.id, deviceId, revokedAt: null }, data: { revokedAt: new Date() } });
    await tx.securityLog.create({ data: { userId: req.user.id, action: 'auth.device.removed', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, metadata: { deviceId } } }).catch(() => null);
  });
}
