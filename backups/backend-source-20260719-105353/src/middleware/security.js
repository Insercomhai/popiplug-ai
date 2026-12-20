import crypto from 'node:crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const blockedPatterns = [
  /<script\b/i,
  /javascript:/i,
  /onerror\s*=/i,
  /onload\s*=/i,
  /\.\.\//,
  /union\s+select/i,
  /sleep\s*\(/i,
  /benchmark\s*\(/i,
  /drop\s+table/i,
  /insert\s+into/i,
  /xp_cmdshell/i
];

const spamPatterns = [
  /(.)\1{24,}/,
  /(https?:\/\/[^\s]+\s*){4,}/i,
  /(free\s+money|crypto\s+airdrop|telegram\s+promo|casino\s+bonus)/i
];

const suspiciousUserAgents = [
  /sqlmap/i,
  /nikto/i,
  /acunetix/i,
  /masscan/i,
  /nessus/i,
  /python-requests/i,
  /curl\//i,
  /wget\//i
];

const auditEvents = [];
const MAX_AUDIT_EVENTS = Number(process.env.AUDIT_LOG_MEMORY_LIMIT || 500);

function getClientId(req) {
  return req.user?.id || ipKeyGenerator(req.ip || 'unknown');
}

function readPayload(req) {
  const pieces = [req.originalUrl || req.url || ''];
  if (req.query && Object.keys(req.query).length) pieces.push(JSON.stringify(req.query));
  if (req.body && Object.keys(req.body).length) pieces.push(JSON.stringify(req.body));
  return pieces.join(' ').slice(0, Number(process.env.SECURITY_SCAN_MAX_CHARS || 16000));
}

function recordAudit(event) {
  auditEvents.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...event
  });
  if (auditEvents.length > MAX_AUDIT_EVENTS) auditEvents.length = MAX_AUDIT_EVENTS;
}

export function getAuditEvents(limit = 100) {
  return auditEvents.slice(0, Math.min(Number(limit) || 100, MAX_AUDIT_EVENTS));
}

export function auditLog(action, req, metadata = {}) {
  recordAudit({
    action,
    ip: req.ip,
    userId: req.user?.id || null,
    method: req.method,
    path: req.originalUrl,
    userAgent: req.headers['user-agent'] || null,
    metadata
  });
}

export const globalRateLimit = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  limit: Number(process.env.RATE_LIMIT_MAX || 600),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Muitas requisicoes. Tente novamente em instantes.' }
});

export const authRateLimit = rateLimit({
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX || 40),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'auth_rate_limited', message: 'Muitas tentativas de autenticacao.' }
});

export const aiRateLimit = rateLimit({
  windowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS || 60 * 1000),
  limit: Number(process.env.AI_RATE_LIMIT_MAX || 60),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientId,
  message: { error: 'ai_rate_limited', message: 'Limite temporario para chamadas de IA atingido.' }
});

export function requestId(req, res, next) {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

export function wafGuard(req, res, next) {
  const payload = readPayload(req);
  const matched = blockedPatterns.find((pattern) => pattern.test(payload));
  if (matched) {
    auditLog('security.waf.blocked', req, { pattern: String(matched) });
    return res.status(403).json({ error: 'waf_blocked', message: 'Requisicao bloqueada pela politica de seguranca.' });
  }
  next();
}

export function antiSpam(req, res, next) {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();
  const payload = readPayload(req);
  const matched = spamPatterns.find((pattern) => pattern.test(payload));
  if (matched) {
    auditLog('security.spam.blocked', req, { pattern: String(matched) });
    return res.status(429).json({ error: 'spam_blocked', message: 'Conteudo bloqueado por regra anti-spam.' });
  }
  next();
}

export function antiBot(req, res, next) {
  const userAgent = req.headers['user-agent'] || '';
  const allowHealth = req.path === '/api/health' || req.originalUrl === '/api/health';
  const allowInternal = req.headers['x-popiplug-internal'] === process.env.INTERNAL_SERVICE_TOKEN;
  const matched = suspiciousUserAgents.find((pattern) => pattern.test(userAgent));

  if (matched && !allowHealth && !allowInternal) {
    auditLog('security.bot.blocked', req, { userAgent, pattern: String(matched) });
    return res.status(403).json({ error: 'bot_blocked', message: 'Cliente bloqueado por politica anti-bot.' });
  }

  next();
}

export function auditMiddleware(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    const isSensitivePath = /^\/api\/(auth|billing|render|public|upload|admin|ai)/.test(req.originalUrl || '');
    const isError = res.statusCode >= 400;
    if (isSensitivePath || isError) {
      auditLog('request.completed', req, {
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt
      });
    }
  });
  next();
}

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}



function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1) || null;
}

export function csrfProtection(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const usesBearer = String(req.headers.authorization || '').startsWith('Bearer ');
  const hasAuthCookie = Boolean(readCookie(req, 'popiplug_access_token') || readCookie(req, 'popiplug_refresh_token'));
  if (!hasAuthCookie || usesBearer) return next();

  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = readCookie(req, 'popiplug_csrf');
  if (!headerToken || !cookieToken || headerToken !== cookieToken) {
    auditLog('security.csrf.blocked', req, {});
    return res.status(403).json({ error: 'csrf_blocked', message: 'CSRF token invalido ou ausente.' });
  }

  next();
}