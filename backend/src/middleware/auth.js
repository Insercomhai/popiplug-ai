import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret() {
  const secret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  if (!secret || secret.length < 24) {
    return 'dev-popiplug-secret-change-this-before-production';
  }
  return secret;
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function sign(value) {
  return crypto.createHmac('sha256', getSecret()).update(value).digest('base64url');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, passwordHash) {
  if (!passwordHash) return false;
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
    plan: user.plan,
    credits: user.credits,
    createdAt: user.createdAt
  };
}

export function createSessionToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const payload = base64url(JSON.stringify({
    sub: user.id,
    email: user.email,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS
  }));
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(req) {
  const authorization = req.headers.authorization || '';
  if (authorization.startsWith('Bearer ')) return authorization.slice(7).trim();
  return null;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  if (signature !== sign(payload)) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
  return data;
}

export async function optionalAuth(req, res, next) {
  try {
    const data = verifySessionToken(readSessionToken(req));
    if (data?.sub) {
      req.user = await prisma.user.findUnique({ where: { id: data.sub } });
    }
    next();
  } catch (error) {
    next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const data = verifySessionToken(readSessionToken(req));
    if (!data?.sub) return res.status(401).json({ error: 'unauthorized', message: 'Login necessario.' });
    const user = await prisma.user.findUnique({ where: { id: data.sub } });
    if (!user) return res.status(401).json({ error: 'unauthorized', message: 'Usuario nao encontrado.' });
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
