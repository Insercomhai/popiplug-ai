import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { publicUser, requireAdmin, requireAuth, verifyPassword, hashPassword } from '../middleware/auth.js';
import { authResponse, changeEmail, clearAuthCookies, createEmailVerification, deleteAccount, disableTwoFactor, forgotPassword, listDevices, loginUser, logoutAllSessions, logoutSession, oauthAuthorization, refreshSession, registerUser, removeDevice, resetPassword, setAuthCookies, setupTwoFactor, verifyEmail, verifyTwoFactor } from '../services/auth.service.js';

const router = Router();
const oauthProviders = ['google', 'apple', 'facebook', 'github', 'microsoft'];

router.post('/register', async (req, res, next) => {
  try {
    const result = await registerUser(req);
    setAuthCookies(res, result.tokens);
    res.status(201).json(authResponse(result));
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'email_exists', message: 'Este e-mail ja esta cadastrado.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const result = await loginUser(req);
    setAuthCookies(res, result.tokens);
    res.json(authResponse(result));
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const result = await refreshSession(req);
    setAuthCookies(res, result);
    res.json({ accessToken: result.accessToken, token: result.accessToken, refreshToken: result.refreshToken, expiresIn: result.expiresIn, user: publicUser(result.user) });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    await logoutSession(req);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/logout-all', requireAuth, async (req, res, next) => {
  try {
    await logoutAllSessions(req);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const result = await forgotPassword(req);
    res.json({ ok: true, message: 'Se o e-mail existir, enviaremos instrucoes de recuperacao de senha.', ...result });
  } catch (error) {
    next(error);
  }
});

router.post('/password/forgot', async (req, res, next) => {
  try {
    const result = await forgotPassword(req);
    res.json({ ok: true, message: 'Se o e-mail existir, enviaremos instrucoes de recuperacao de senha.', ...result });
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    await resetPassword(req);
    res.json({ ok: true, message: 'Senha atualizada com sucesso.' });
  } catch (error) {
    next(error);
  }
});

router.post('/password/reset', async (req, res, next) => {
  try {
    await resetPassword(req);
    res.json({ ok: true, message: 'Senha atualizada com sucesso.' });
  } catch (error) {
    next(error);
  }
});

router.post('/verify-email', async (req, res, next) => {
  try {
    await verifyEmail(req);
    res.json({ ok: true, message: 'E-mail verificado.' });
  } catch (error) {
    next(error);
  }
});

router.post('/email/verify', async (req, res, next) => {
  try {
    await verifyEmail(req);
    res.json({ ok: true, message: 'E-mail verificado.' });
  } catch (error) {
    next(error);
  }
});

router.post('/resend-verification', requireAuth, async (req, res, next) => {
  try {
    const result = await createEmailVerification(req.user, req);
    res.json({ ok: true, message: 'Solicitacao de verificacao de e-mail registrada.', sent: result.email.sent });
  } catch (error) {
    next(error);
  }
});

router.post('/email/send-verification', requireAuth, async (req, res, next) => {
  try {
    const result = await createEmailVerification(req.user, req);
    res.json({ ok: true, message: 'Solicitacao de verificacao de e-mail registrada.', sent: result.email.sent });
  } catch (error) {
    next(error);
  }
});

router.get('/profile', requireAuth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const avatarUrl = String(req.body.avatarUrl || '').trim() || null;
    const username = String(req.body.username || req.user.username || '').trim() || null;
    const locale = String(req.body.locale || req.user.locale || 'pt-BR').trim();
    const theme = String(req.body.theme || req.user.theme || 'system').trim();
    const timezone = String(req.body.timezone || req.user.timezone || 'America/Sao_Paulo').trim();
    const preferences = req.body.preferences && typeof req.body.preferences === 'object' ? req.body.preferences : req.user.preferences || {};
    const user = await prisma.user.update({ where: { id: req.user.id }, data: { name: name || null, username, avatarUrl, locale, timezone, theme, preferences } });
    await prisma.securityLog.create({ data: { userId: req.user.id, action: 'account.profile.updated', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, metadata: { fields: Object.keys(req.body || {}) } } }).catch(() => null);
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get('/sessions', requireAuth, async (req, res, next) => {
  try {
    const sessions = await prisma.authSession.findMany({ where: { userId: req.user.id }, orderBy: { lastActiveAt: 'desc' }, take: 50 });
    const loginHistory = await prisma.loginHistory.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
    res.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        label: session.id === req.auth?.sessionId ? 'Sessao atual' : 'Sessao web',
        device: session.userAgent || 'Unknown device',
        ip: session.ipAddress,
        current: session.id === req.auth?.sessionId,
        revokedAt: session.revokedAt,
        expiresAt: session.expiresAt,
        lastActiveAt: session.lastActiveAt
      })),
      loginHistory
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/sessions/:id', requireAuth, async (req, res, next) => {
  try {
    await prisma.authSession.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: { revokedAt: new Date() } });
    await prisma.refreshToken.updateMany({ where: { sessionId: req.params.id, userId: req.user.id }, data: { revokedAt: new Date() } });
    await prisma.securityLog.create({ data: { userId: req.user.id, action: 'auth.session.revoked', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, metadata: { sessionId: req.params.id } } }).catch(() => null);
    res.json({ ok: true, revoked: req.params.id });
  } catch (error) {
    next(error);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!(await verifyPassword(currentPassword, req.user.passwordHash))) return res.status(401).json({ error: 'invalid_current_password', message: 'Senha atual incorreta.' });
    if (newPassword.length < 8) return res.status(400).json({ error: 'weak_password', message: 'A nova senha precisa ter pelo menos 8 caracteres.' });
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await hashPassword(newPassword) } });
    await prisma.refreshToken.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await prisma.securityLog.create({ data: { userId: req.user.id, action: 'auth.password.changed', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
    clearAuthCookies(res);
    res.json({ ok: true, message: 'Senha alterada com sucesso. Entre novamente.' });
  } catch (error) {
    next(error);
  }
});

router.post('/change-email', requireAuth, async (req, res, next) => {
  try {
    const user = await changeEmail(req);
    res.json({ ok: true, user: publicUser(user), emailVerificationRequired: true });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'email_exists', message: 'Este e-mail ja esta cadastrado.' });
    next(error);
  }
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    await deleteAccount(req);
    clearAuthCookies(res);
    res.json({ ok: true, deleted: true });
  } catch (error) {
    next(error);
  }
});

router.get('/devices', requireAuth, async (req, res, next) => {
  try {
    const devices = await listDevices(req.user.id);
    res.json({ devices });
  } catch (error) {
    next(error);
  }
});

router.delete('/devices/:id', requireAuth, async (req, res, next) => {
  try {
    await removeDevice(req, req.params.id);
    res.json({ ok: true, removed: req.params.id });
  } catch (error) {
    next(error);
  }
});
router.post('/security/change-password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!(await verifyPassword(currentPassword, req.user.passwordHash))) return res.status(401).json({ error: 'invalid_current_password', message: 'Senha atual incorreta.' });
    if (newPassword.length < 8) return res.status(400).json({ error: 'weak_password', message: 'A nova senha precisa ter pelo menos 8 caracteres.' });
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await hashPassword(newPassword) } });
    await prisma.refreshToken.updateMany({ where: { userId: req.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await prisma.securityLog.create({ data: { userId: req.user.id, action: 'auth.password.changed', ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } }).catch(() => null);
    res.json({ ok: true, message: 'Senha alterada com sucesso. Entre novamente nos outros dispositivos.' });
  } catch (error) {
    next(error);
  }
});

router.post('/2fa/setup', requireAuth, async (req, res, next) => {
  try {
    res.json(await setupTwoFactor(req));
  } catch (error) {
    next(error);
  }
});

router.post('/2fa/verify', requireAuth, async (req, res, next) => {
  try {
    const twoFactor = await verifyTwoFactor(req);
    res.json({ ok: true, twoFactor: { enabled: twoFactor.enabled, verifiedAt: twoFactor.verifiedAt } });
  } catch (error) {
    next(error);
  }
});

router.post('/2fa/disable', requireAuth, async (req, res, next) => {
  try {
    const twoFactor = await disableTwoFactor(req);
    res.json({ ok: true, twoFactor: { enabled: twoFactor.enabled } });
  } catch (error) {
    next(error);
  }
});
oauthProviders.forEach((provider) => {
  router.post(`/oauth/${provider}`, (req, res, next) => {
    try {
      res.json(oauthAuthorization(provider));
    } catch (error) {
      next(error);
    }
  });
});

router.post('/oauth/:provider', (req, res, next) => {
  try {
    res.json(oauthAuthorization(String(req.params.provider || '').toLowerCase()));
  } catch (error) {
    next(error);
  }
});

router.get('/admin/security', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const [users, sessions, lockedUsers, pendingVerifications, loginHistory, securityLogs] = await Promise.all([
      prisma.user.count(),
      prisma.authSession.count({ where: { revokedAt: null, expiresAt: { gt: new Date() } } }),
      prisma.user.findMany({ where: { lockedUntil: { gt: new Date() } }, take: 50 }),
      prisma.emailVerification.count({ where: { usedAt: null, expiresAt: { gt: new Date() } } }),
      prisma.loginHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.securityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    ]);
    res.json({ stats: { users, sessions, pendingVerifications }, lockedUsers, loginHistory, securityLogs });
  } catch (error) {
    next(error);
  }
});

export default router;