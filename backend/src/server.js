import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino-http';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import uploadRouter from './routes/upload.js';
import jobsRouter from './routes/jobs.js';
import renderRouter from './routes/render.js';
import billingRouter from './routes/billing.js';
import aiRouter from './routes/ai.js';
import projectsRouter from './routes/projects.js';
import modelsRouter from './routes/models.js';
import { ensureStorage, storageDir } from './services/storage.service.js';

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
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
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
app.use(express.json({ limit: '10mb' }));
app.use(pino());
app.use('/storage', express.static(storageDir));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/render', renderRouter);
app.use('/api/billing', billingRouter);
app.use('/api/ai', aiRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/models', modelsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'not_found', path: req.originalUrl });
});

app.use((error, req, res, next) => {
  req.log?.error(error);
  const status = error.status || error.statusCode || 500;
  res.status(status).json({
    error: error.code || (status >= 500 ? 'internal_error' : 'request_error'),
    message: error.message,
    providerMessage: error.providerMessage || undefined
  });
});

await ensureStorage();

app.listen(port, '0.0.0.0', () => {
  console.log(`POPIPLUG backend running on port ${port}`);
});
