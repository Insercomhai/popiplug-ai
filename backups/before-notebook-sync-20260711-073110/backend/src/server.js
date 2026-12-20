import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino-http';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import uploadRouter from './routes/upload.js';
import mediaRouter from './routes/media.js';
import notificationsRouter from './routes/notifications.js';
import jobsRouter from './routes/jobs.js';
import renderRouter from './routes/render.js';
import billingRouter from './routes/billing.js';
import aiRouter from './routes/ai.js';
import imageRouter from './routes/image.js';
import projectsRouter from './routes/projects.js';
import modelsRouter from './routes/models.js';
import routerRouter from './routes/router.js';
import providersRouter from './routes/providers.js';
import publicApiRouter from './routes/public-api.js';
import streamRouter from './routes/stream.js';
import securityRouter from './routes/security.js';
import marketplaceRouter from './routes/marketplace.js';
import workflowsRouter from './routes/workflows.js';
import organizationsRouter from './routes/organizations.js';
import workspacesRouter from './routes/workspaces.js';
import teamsRouter from './routes/teams.js';
import invitationsRouter from './routes/invitations.js';
import creatorRouter from './routes/creator.js';
import promptsRouter from './routes/prompts.js';
import stylesRouter from './routes/styles.js';
import assetsRouter from './routes/assets.js';
import assistantRouter from './routes/assistant.js';
import adminRouter from './routes/admin.js';
import analyticsRouter from './routes/analytics.js';
import governanceRouter from './routes/governance.js';
import policiesRouter from './routes/policies.js';
import approvalsRouter from './routes/approvals.js';
import enterpriseBillingRouter from './routes/enterprise-billing.js';
import auditRouter from './routes/audit.js';
import complianceRouter from './routes/compliance.js';
import quotasRouter from './routes/quotas.js';
import operationsRouter from './routes/operations.js';
import observabilityRouter from './routes/observability.js';
import alertsRouter from './routes/alerts.js';
import reportsRouter from './routes/reports.js';
import simulationsRouter from './routes/simulations.js';
import developerRouter from './routes/developer.js';
import v1Router from './routes/v1.js';
import { ensureStorage, storageDir } from './services/storage.service.js';
import { startWorkflowScheduler } from './services/workflow-scheduler.service.js';
import { antiBot, antiSpam, auditMiddleware, csrfProtection, globalRateLimit, securityHeaders, wafGuard, authRateLimit, aiRateLimit } from './middleware/security.js';
import { analyticsPerformanceMiddleware } from './services/analytics.service.js';
import { prisma } from './db/prisma.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const defaultCorsOrigins = [
  'https://ai.popiplug.com',
  'https://popiplug.com',
  'https://www.popiplug.com'
];
const allowedCorsOrigins = new Set(
  (process.env.CORS_ORIGIN || defaultCorsOrigins.join(','))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(securityHeaders);
app.use(globalRateLimit);
app.use(antiBot);
app.use(compression({
  filter(req, res) {
    if (req.headers.accept?.includes('text/event-stream')) return false;
    return compression.filter(req, res);
  },
  threshold: Number(process.env.COMPRESSION_THRESHOLD_BYTES || 1024)
}));
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedCorsOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by POPIPLUG AI CORS policy'));
  }
}));
app.use('/api/billing/webhooks/stripe', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(wafGuard);
app.use(antiSpam);
app.use(csrfProtection);
app.use(auditMiddleware);
app.use(analyticsPerformanceMiddleware);
app.use(pino());
app.use('/storage', express.static(storageDir, {
  maxAge: process.env.STORAGE_CACHE_MAX_AGE || '7d',
  immutable: true,
  setHeaders(res) {
    res.setHeader('X-POPIPLUG-CDN-Ready', 'true');
  }
}));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRateLimit, authRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/media', mediaRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/render', aiRateLimit, renderRouter);
app.use('/api/billing', billingRouter);
app.use('/api/ai', aiRateLimit, aiRouter);
app.use('/api/image', aiRateLimit, imageRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/models', modelsRouter);
app.use('/api/router', aiRateLimit, routerRouter);
app.use('/api/providers', aiRateLimit, providersRouter);
app.use('/api/public', publicApiRouter);
app.use('/api/security', securityRouter);
app.use('/api/marketplace', marketplaceRouter);
app.use('/api/workflows', workflowsRouter);
app.use('/api/organizations', organizationsRouter);
app.use('/api/workspaces', workspacesRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/invitations', invitationsRouter);
app.use('/api/creator', creatorRouter);
app.use('/api/prompts', promptsRouter);
app.use('/api/styles', stylesRouter);
app.use('/api/assets', assetsRouter);
app.use('/api/assistant', aiRateLimit, assistantRouter);
app.use('/api/admin', authRateLimit, adminRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/governance', governanceRouter);
app.use('/api/policies', policiesRouter);
app.use('/api/approvals', approvalsRouter);
app.use('/api/enterprise/billing', enterpriseBillingRouter);
app.use('/api/audit', auditRouter);
app.use('/api/compliance', complianceRouter);
app.use('/api/quotas', quotasRouter);
app.use('/api/operations', operationsRouter);
app.use('/api/observability', observabilityRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/simulations', simulationsRouter);
app.use('/api/developer', authRateLimit, developerRouter);
app.use('/api/v1', v1Router);
app.use('/api/stream', streamRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'not_found', path: req.originalUrl });
});

app.use((error, req, res, next) => {
  req.log?.error(error);
  prisma.analyticsError?.create({ data: { source: 'backend', code: error.code || null, message: String(error.message || 'Unhandled error').slice(0, 500), statusCode: error.status || error.statusCode || 500, path: req.path, method: req.method, userId: req.user?.id || null, requestId: req.requestId || null } }).catch(() => null);
  const status = error.status || error.statusCode || 500;
  res.status(status).json({
    error: error.code || (status >= 500 ? 'internal_error' : 'request_error'),
    message: error.message,
    providerMessage: error.providerMessage || undefined
  });
});

await ensureStorage();
startWorkflowScheduler();

app.listen(port, '0.0.0.0', () => {
  console.log(`POPIPLUG backend running on port ${port}`);
});

















