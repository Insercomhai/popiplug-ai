import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { createSessionToken, hashPassword, publicUser, requireAuth, verifyPassword } from '../middleware/auth.js';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

router.post('/register', async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim() || null;

    if (!emailPattern.test(email)) return res.status(400).json({ error: 'invalid_email', message: 'Informe um e-mail valido.' });
    if (password.length < 6) return res.status(400).json({ error: 'weak_password', message: 'A senha precisa ter pelo menos 6 caracteres.' });

    const user = await prisma.user.create({
      data: { email, name, passwordHash: hashPassword(password) }
    });

    res.status(201).json({ token: createSessionToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'email_exists', message: 'Este e-mail ja esta cadastrado.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'invalid_credentials', message: 'E-mail ou senha incorretos.' });
    }

    res.json({ token: createSessionToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.post('/logout', (req, res) => {
  res.json({ ok: true });
});

export default router;
