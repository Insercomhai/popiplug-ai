import crypto from 'node:crypto';

function parseDuration(value, fallbackSeconds) {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d+)([smhd])?$/i);
  if (!match) return fallbackSeconds;
  const amount = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * multipliers[unit];
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function secret(kind = 'access') {
  const key = kind === 'refresh' ? process.env.JWT_REFRESH_SECRET : process.env.JWT_SECRET;
  if (key && key.length >= 32) return key;
  return kind === 'refresh' ? 'dev-refresh-secret-change-before-production-32' : 'dev-access-secret-change-before-production-32';
}

export function accessTokenSeconds() {
  return parseDuration(process.env.JWT_ACCESS_EXPIRES || process.env.ACCESS_TOKEN_EXPIRES || '15m', 900);
}

export function refreshTokenSeconds(rememberMe = false) {
  return parseDuration(process.env.JWT_REFRESH_EXPIRES || process.env.REFRESH_TOKEN_EXPIRES || (rememberMe ? '30d' : '7d'), rememberMe ? 2592000 : 604800);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function createJwt(payload, { kind = 'access', expiresIn = accessTokenSeconds(), jwtId = crypto.randomUUID() } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const body = { ...payload, typ: kind, jti: jwtId, iat: now, exp: now + expiresIn };
  const encoded = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(body))}`;
  const signature = crypto.createHmac('sha256', secret(kind)).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyJwt(token, kind = 'access') {
  if (!token || String(token).split('.').length !== 3) return null;
  const [header, payload, signature] = String(token).split('.');
  const expected = crypto.createHmac('sha256', secret(kind)).update(`${header}.${payload}`).digest('base64url');
  if (expected.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (data.typ !== kind) return null;
  if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
  return data;
}