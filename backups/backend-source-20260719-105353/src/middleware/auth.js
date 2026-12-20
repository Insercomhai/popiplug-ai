import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../db/prisma.js';
import { createJwt, hashToken, verifyJwt } from '../services/token.service.js';

const LEGACY_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function legacySecret() {
  const secret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  if (!secret || secret.length < 24) return 'dev-popiplug-secret-change-this-before-production';
  return secret;
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function legacySign(value) {
  return crypto.createHmac('sha256', legacySecret()).update(value).digest('base64url');
}

export async function hashPassword(password) {
  const hash = await bcrypt.hash(String(password), 12);
  return `bcrypt$${hash}`;
}

export function hashPasswordSync(password) {
  const hash = bcrypt.hashSync(String(password), 12);
  return `bcrypt$${hash}`;
}

export async function verifyPassword(password, passwordHash) {
  if (!passwordHash) return false;
  if (passwordHash.startsWith('bcrypt$')) return bcrypt.compare(String(password), passwordHash.slice(7));

  const [scheme, salt, stored] = passwordHash.split('$');
  if (scheme !== 'scrypt' || !salt || !stored) return false;
  const current = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(stored, 'hex');
  return current.length === expected.length && crypto.timingSafeEqual(current, expected);
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    username: user.username || null,
    plan: user.plan,
    credits: user.credits,
    emailVerified: Boolean(user.emailVerified),
    avatarUrl: user.avatarUrl || null,
    locale: user.locale || 'pt-BR',
    timezone: user.timezone || 'America/Sao_Paulo',
    theme: user.theme || 'system',
    preferences: user.preferences || {},
    createdAt: user.createdAt
  };
}

export function createSessionToken(user) {
  return createJwt({ sub: user.id, email: user.email, sid: null }, { kind: 'access' });
}

export function createLegacySessionToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const payload = base64url(JSON.stringify({ sub: user.id, email: user.email, iat: now, exp: now + LEGACY_TOKEN_TTL_SECONDS }));
  return `${payload}.${legacySign(payload)}`;
}

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1) || null;
}

export function readSessionToken(req) {
  const authorization = req.headers.authorization || '';
  if (authorization.startsWith('Bearer ')) return authorization.slice(7).trim();
  return readCookie(req, 'popiplug_access_token');
}

function verifyLegacyToken(token) {
  if (!token || !token.includes('.') || token.split('.').length !== 2) return null;
  const [payload, signature] = token.split('.');
  if (signature !== legacySign(payload)) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
  return data;
}

export function verifySessionToken(token) {
  return verifyJwt(token, 'access') || verifyLegacyToken(token);
}

async function isBlacklisted(token) {
  const tokenHash = hashToken(token);
  const existing = await prisma.tokenBlacklist.findUnique({ where: { tokenHash } }).catch(() => null);
  return Boolean(existing && existing.expiresAt > new Date());
}

async function attachUser(req, data, token) {
  if (!data?.sub) return null;
  if (await isBlacklisted(token)) return null;
  const user = await prisma.user.findUnique({ where: { id: data.sub } });
  if (!user) return null;
  req.user = user;
  req.auth = { token, tokenId: data.jti || null, sessionId: data.sid || null, legacy: !data.typ };
  if (data.sid) {
    await prisma.authSession.update({ where: { id: data.sid }, data: { lastActiveAt: new Date() } }).catch(() => null);
  }
  return user;
}

export async function optionalAuth(req, res, next) {
  try {
    const token = readSessionToken(req);
    const data = verifySessionToken(token);
    if (data?.sub) await attachUser(req, data, token);
    next();
  } catch {
    next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const token = readSessionToken(req);
    const data = verifySessionToken(token);
    const user = data?.sub ? await attachUser(req, data, token) : null;
    if (!user) return res.status(401).json({ error: 'unauthorized', message: 'Login necessario.' });
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  const emails = String(process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (!req.user) return res.status(401).json({ error: 'unauthorized', message: 'Login necessario.' });
  if (!emails.includes(String(req.user.email || '').toLowerCase())) return res.status(403).json({ error: 'forbidden', message: 'Acesso admin necessario.' });
  next();
}