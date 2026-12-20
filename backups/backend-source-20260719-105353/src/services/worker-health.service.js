import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { prisma } from '../db/prisma.js';
import { checkQueue, getQueueStats } from './queue.service.js';
import { ensureStorage, tempDir } from './storage.service.js';

const execFileAsync = promisify(execFile);

export const WORKER_TYPES = ['media', 'image', 'video', 'audio', 'document'];

export function workerDeploymentConfig(env = process.env) {
  return {
    enabled: String(env.MEDIA_WORKERS_ENABLED ?? 'true') === 'true',
    concurrency: Math.max(1, Number(env.MEDIA_WORKER_CONCURRENCY || 1)),
    types: String(env.MEDIA_WORKER_TYPES || WORKER_TYPES.join(',')).split(',').map((type) => type.trim()).filter(Boolean),
    workerType: String(env.WORKER_TYPE || 'media').toLowerCase(),
    ffmpegPath: env.FFMPEG_PATH || 'ffmpeg',
    ffprobePath: env.FFPROBE_PATH || 'ffprobe',
    pdfRendererPath: env.PDF_RENDERER_PATH || '',
    healthcheckEnabled: String(env.WORKER_HEALTHCHECK_ENABLED ?? 'true') === 'true',
    healthcheckIntervalSeconds: Math.max(5, Number(env.WORKER_HEALTHCHECK_INTERVAL_SECONDS || 30))
  };
}

export async function checkBinary({ name, command, args = ['-version'], optional = false, timeoutMs = 5000 }) {
  if (!command) return { name, status: optional ? 'optional' : 'missing', optional, message: optional ? 'Not configured.' : 'Command path is not configured.' };
  try {
    const started = Date.now();
    const result = await execFileAsync(command, args, { timeout: timeoutMs, windowsHide: true, maxBuffer: 1024 * 1024 });
    const firstLine = String(result.stdout || result.stderr || '').split(/\r?\n/).find(Boolean) || 'available';
    return { name, status: 'ok', optional, command, latencyMs: Date.now() - started, version: firstLine.slice(0, 180) };
  } catch (error) {
    return { name, status: optional ? 'optional_unavailable' : 'error', optional, command, message: error.code === 'ENOENT' ? 'Command not found.' : String(error.message || error).slice(0, 240) };
  }
}

export async function checkDatabase() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', latencyMs: Date.now() - started };
  } catch (error) {
    return { status: 'error', message: String(error.message || error).slice(0, 240) };
  }
}

export async function checkStorageWritable() {
  try {
    await ensureStorage();
    await fs.mkdir(tempDir, { recursive: true });
    const target = path.join(tempDir, `worker-health-${process.pid}-${Date.now()}.tmp`);
    await fs.writeFile(target, 'ok');
    await fs.unlink(target).catch(() => null);
    return { status: 'ok', path: tempDir };
  } catch (error) {
    return { status: 'error', path: tempDir, message: String(error.message || error).slice(0, 240) };
  }
}

export async function checkWorkerHeartbeat({ maxAgeSeconds = 120 } = {}) {
  try {
    const workers = await prisma.workerNode?.findMany({ orderBy: { heartbeatAt: 'desc' }, take: 25 }).catch(() => []) || [];
    const cutoff = Date.now() - maxAgeSeconds * 1000;
    const active = workers.filter((worker) => worker.heartbeatAt && new Date(worker.heartbeatAt).getTime() >= cutoff);
    return { status: active.length ? 'ok' : 'stale', active: active.length, total: workers.length, workers };
  } catch (error) {
    return { status: 'error', message: String(error.message || error).slice(0, 240), active: 0, total: 0, workers: [] };
  }
}

export function summarizeHealth(checks) {
  const required = [checks.ffmpeg, checks.ffprobe, checks.database, checks.queue, checks.storage].filter(Boolean);
  const failed = required.filter((check) => !['ok', 'optional', 'optional_unavailable'].includes(check.status));
  return failed.length ? 'error' : 'ok';
}

export async function getWorkerHealth({ includeWorkers = true } = {}) {
  const config = workerDeploymentConfig();
  const [ffmpeg, ffprobe, pdfRenderer, database, storage, queueStatus, queueStats, heartbeat] = await Promise.all([
    checkBinary({ name: 'ffmpeg', command: config.ffmpegPath }),
    checkBinary({ name: 'ffprobe', command: config.ffprobePath }),
    checkBinary({ name: 'pdfRenderer', command: config.pdfRendererPath, optional: true }),
    checkDatabase(),
    checkStorageWritable(),
    checkQueue().then((status) => ({ status, provider: 'redis' })).catch((error) => ({ status: 'error', message: error.message })),
    getQueueStats(),
    includeWorkers ? checkWorkerHeartbeat() : Promise.resolve(null)
  ]);
  const checks = { ffmpeg, ffprobe, pdfRenderer, database, storage, queue: queueStatus, queueStats, heartbeat };
  return { status: summarizeHealth(checks), config, checks, checkedAt: new Date().toISOString() };
}
