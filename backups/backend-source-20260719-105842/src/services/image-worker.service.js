import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { prisma } from '../db/prisma.js';
import { createMediaFileRecord, ensureStorage, getStorageConfig, mediaDir, putLocalFile, storageKeyFor, tempDir } from './storage.service.js';
import { addCredits, refundReservedCredits } from './credits.service.js';
import { emitJobEvent, retryJob } from './job-engine.service.js';

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const PRIVATE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

export function isImageJob(job = {}) {
  const type = String(job.type || '').toLowerCase();
  return type.includes('image') || ['upscale', 'inpainting', 'outpainting', 'background-removal', 'background-replacement', 'image-editing', 'image-variation', 'face-swap', 'face-restoration', 'line-art', 'colorization', 'relighting'].includes(type);
}

function isPrivateHost(hostname = '') {
  const host = hostname.toLowerCase();
  if (PRIVATE_HOSTS.has(host)) return true;
  const ipVersion = net.isIP(host);
  if (ipVersion === 4) return /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host);
  if (ipVersion === 6) return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80');
  return false;
}

export function validateProviderOutputUrl(value) {
  const url = new URL(String(value || ''));
  if (url.protocol !== 'https:') throw Object.assign(new Error('Provider output URL must use HTTPS.'), { code: 'invalid_provider_url' });
  if (isPrivateHost(url.hostname)) throw Object.assign(new Error('Provider output URL targets a private host.'), { code: 'private_provider_url' });
  return url.toString();
}

export function extractImageOutputs(result = {}) {
  const candidates = [];
  const push = (value) => {
    if (!value) return;
    if (typeof value === 'string') candidates.push({ url: value });
    else if (Array.isArray(value)) value.forEach(push);
    else if (typeof value === 'object') {
      if (value.url) candidates.push({ ...value, url: value.url });
      if (value.outputUrl) candidates.push({ ...value, url: value.outputUrl });
      if (value.src) candidates.push({ ...value, url: value.src });
      if (value.image) push(value.image);
      if (value.images) push(value.images);
      if (value.output) push(value.output);
    }
  };
  push(result?.result?.output);
  push(result?.result?.url);
  push(result?.result?.images);
  push(result?.output);
  push(result?.url);
  push(result?.images);
  return candidates.filter((item, index, items) => item.url && items.findIndex((other) => other.url === item.url) === index);
}

export function normalizeImageMime(mimeType = '', sourceUrl = '') {
  const clean = String(mimeType || '').split(';')[0].toLowerCase();
  if (IMAGE_MIME_TYPES.has(clean)) return clean;
  const pathname = (() => { try { return new URL(sourceUrl).pathname; } catch { return sourceUrl; } })();
  const ext = path.extname(pathname).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  throw Object.assign(new Error(`Unsupported provider image MIME type: ${mimeType || ext || 'unknown'}`), { code: 'invalid_image_mime' });
}

export async function logImageWorker({ generationId = null, jobId = null, level = 'info', event, message = null, metadata = {} }) {
  return prisma.imageWorkerLog?.create({ data: { generationId, jobId, level, event, message, metadata } }).catch(() => null);
}

export async function recordImageFailure({ generationId = null, jobId = null, code = null, message, retryable = true, metadata = {} }) {
  await logImageWorker({ generationId, jobId, level: 'error', event: 'image.processing.failed', message, metadata: { code, ...metadata } });
  return prisma.imageProcessingFailure?.create({ data: { generationId, jobId, code, message: String(message || 'Image processing failed').slice(0, 1000), retryable, attempts: Number(metadata.attempts || 0), metadata } }).catch(() => null);
}

async function downloadProviderImage(url, { maxBytes = null } = {}) {
  const safeUrl = validateProviderOutputUrl(url);
  const response = await fetch(safeUrl, { redirect: 'follow' });
  const mimeType = normalizeImageMime(response.headers.get('content-type'), safeUrl);
  const length = Number(response.headers.get('content-length') || 0);
  const limit = Number(maxBytes || getStorageConfig().maxUploadBytes);
  if (!response.ok) throw Object.assign(new Error(`Provider output download failed: ${response.status}`), { code: 'provider_download_failed' });
  if (length && length > limit) throw Object.assign(new Error('Provider output exceeds media size limit.'), { code: 'provider_output_too_large' });
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > limit) throw Object.assign(new Error('Provider output exceeds media size limit.'), { code: 'provider_output_too_large' });
  await ensureStorage();
  await fs.mkdir(tempDir, { recursive: true });
  const ext = mimeType === 'image/jpeg' ? '.jpg' : `.${mimeType.split('/')[1]}`;
  const tempPath = path.join(tempDir, `image-worker-${crypto.randomUUID()}${ext}`);
  await fs.writeFile(tempPath, bytes);
  return { tempPath, mimeType, sizeBytes: bytes.length, checksum: crypto.createHash('sha256').update(bytes).digest('hex'), sourceUrl: safeUrl, extension: ext };
}

async function ingestOutput({ userId, job, output, generationId, index }) {
  if (output.mediaFileId) {
    const file = await prisma.mediaFile.findFirst({ where: { id: output.mediaFileId, ownerId: userId } });
    if (!file) throw Object.assign(new Error('Referenced media output is missing or not owned by user.'), { code: 'media_output_forbidden' });
    return file;
  }
  const downloaded = await downloadProviderImage(output.url);
  const storageKey = storageKeyFor({ ownerId: userId, kind: 'generated', fileName: `${job.id}-${index}${downloaded.extension}` });
  await putLocalFile({ sourcePath: downloaded.tempPath, storageKey });
  return createMediaFileRecord({ userId, originalName: `${job.id}-${index}${downloaded.extension}`, storageKey: storageKey.replaceAll('\\', '/'), mimeType: downloaded.mimeType, sizeBytes: downloaded.sizeBytes, kind: 'generated', visibility: 'private', metadata: { source: 'image_worker', jobId: job.id, generationId, providerOutput: downloaded.sourceUrl, checksum: downloaded.checksum } });
}

export async function ensureImageGenerationForJob(job) {
  if (!job?.userId) throw Object.assign(new Error('Image jobs must belong to a user.'), { code: 'image_job_owner_required', statusCode: 400 });
  const existing = await prisma.imageGeneration?.findUnique({ where: { jobId: job.id } }).catch(() => null);
  if (existing) return existing;
  return prisma.imageGeneration.create({ data: { userId: job.userId, jobId: job.id, operation: job.type, status: job.status || 'completed', prompt: job.prompt || job.input?.prompt || 'Image generation', negativePrompt: job.input?.negativePrompt || job.input?.negative_prompt || null, model: job.model || job.input?.model || null, provider: job.provider || job.input?.provider || null, seed: job.seed || job.input?.seed || null, width: Number(job.input?.width || 0) || null, height: Number(job.input?.height || 0) || null, aspectRatio: job.aspectRatio || job.input?.aspectRatio || null, style: job.input?.style || null, batchSize: Number(job.input?.batchSize || 1), creditsUsed: Number(job.cost || 0), metadata: { source: 'image_worker_backfill', input: job.input || {} } } });
}

export async function processCompletedImageJob(job, result = job?.output, { force = false } = {}) {
  if (!isImageJob(job)) return null;
  if (!job?.userId) throw Object.assign(new Error('Image job has no owner.'), { code: 'image_job_owner_required', statusCode: 400 });
  const generation = await ensureImageGenerationForJob(job);
  const existingOutputs = await prisma.imageGenerationOutput?.count({ where: { generationId: generation.id } }).catch(() => 0);
  if (existingOutputs && !force) throw Object.assign(new Error('Image job already finalized.'), { code: 'image_already_finalized', statusCode: 409 });
  const outputs = extractImageOutputs(result);
  if (!outputs.length) throw Object.assign(new Error('No image outputs found in provider result.'), { code: 'image_output_missing', statusCode: 400 });
  await logImageWorker({ generationId: generation.id, jobId: job.id, event: 'image.finalize.started', metadata: { outputs: outputs.length } });
  const mediaFiles = [];
  for (const [index, output] of outputs.entries()) {
    const file = await ingestOutput({ userId: job.userId, job, output, generationId: generation.id, index });
    mediaFiles.push(file);
    await prisma.imageGenerationOutput?.upsert({ where: { generationId_mediaFileId: { generationId: generation.id, mediaFileId: file.id } }, update: { sortOrder: index, metadata: { output } }, create: { generationId: generation.id, mediaFileId: file.id, sourceUrl: output.url || null, width: output.width || null, height: output.height || null, mimeType: file.mimeType, sizeBytes: file.sizeBytes, checksum: file.checksum || file.metadata?.checksum || null, sortOrder: index, metadata: { output } } }).catch(() => null);
    await prisma.mediaUsage?.create({ data: { fileId: file.id, ownerId: job.userId, usageType: 'image_generation_output', targetType: 'image_generation', targetId: generation.id, metadata: { jobId: job.id } } }).catch(() => null);
  }
  const updated = await prisma.imageGeneration.update({ where: { id: generation.id }, data: { status: 'completed', mediaFileId: mediaFiles[0]?.id || generation.mediaFileId, generatedImages: mediaFiles.map((file) => ({ id: file.id, url: file.url || `/api/media/files/${file.id}/download-url`, storageKey: file.storageKey, mimeType: file.mimeType })), executionTimeMs: job.startedAt ? Date.now() - new Date(job.startedAt).getTime() : null, creditsUsed: Number(job.creditsConsumed || job.cost || generation.creditsUsed || 0), metadata: { ...(generation.metadata || {}), finalizedAt: new Date().toISOString(), outputCount: mediaFiles.length, communityReady: true, marketplaceReady: true } } });
  await prisma.imageGenerationMetadata?.upsert({ where: { generationId_key: { generationId: generation.id, key: 'worker' } }, update: { value: { finalizedAt: new Date().toISOString(), outputCount: mediaFiles.length } }, create: { generationId: generation.id, key: 'worker', value: { finalizedAt: new Date().toISOString(), outputCount: mediaFiles.length } } }).catch(() => null);
  await logImageWorker({ generationId: generation.id, jobId: job.id, event: 'image.finalize.completed', metadata: { mediaFileIds: mediaFiles.map((file) => file.id) } });
  await emitJobEvent(job.id, 'image.finalized', { generationId: generation.id, outputs: mediaFiles.length }).catch(() => null);
  return { generation: updated, outputs: mediaFiles };
}

export async function processFailedImageJob(job, error = {}) {
  if (!isImageJob(job)) return null;
  const generation = await ensureImageGenerationForJob(job).catch(() => null);
  if (generation) await prisma.imageGeneration.update({ where: { id: generation.id }, data: { status: 'failed', metadata: { ...(generation.metadata || {}), failure: { code: error.code || null, message: error.message || String(error) } } } }).catch(() => null);
  const amount = Number(job.creditsConsumed || 0);
  if (job.userId && job.status === 'completed' && amount > 0) {
    await addCredits({ userId: job.userId, amount, reason: 'image_finalization_failed_refund', provider: 'image_worker', metadata: { jobId: job.id, code: error.code || null } }).catch(() => null);
  }
  await recordImageFailure({ generationId: generation?.id || null, jobId: job.id, code: error.code || 'image_job_failed', message: error.message || String(error), retryable: Number(job.attempts || 0) < Number(job.maxRetries || 0), metadata: { provider: job.provider, refundedCredits: job.status === 'completed' ? amount : 0 } });
  return { generation, refunded: job.status === 'completed' && amount > 0, amount };
}

export async function refundImageJob(job, { reason = 'image_worker_refund' } = {}) {
  if (!job?.userId) throw Object.assign(new Error('Image job has no owner.'), { code: 'image_job_owner_required', statusCode: 400 });
  if (Number(job.cost || 0) > 0) await refundReservedCredits({ userId: job.userId, amount: job.cost, tool: job.type, reason, jobId: job.id }).catch(() => null);
  const generation = await ensureImageGenerationForJob(job).catch(() => null);
  if (generation) await prisma.imageGeneration.update({ where: { id: generation.id }, data: { status: 'refunded' } }).catch(() => null);
  await logImageWorker({ generationId: generation?.id || null, jobId: job.id, event: 'image.refunded', metadata: { reason, amount: job.cost || 0 } });
  return { generation, refunded: true, amount: job.cost || 0 };
}

export async function retryImageProcessing(failureId) {
  const failure = await prisma.imageProcessingFailure.findUnique({ where: { id: failureId } });
  if (!failure?.jobId) throw Object.assign(new Error('Failure is not retryable.'), { statusCode: 400, code: 'image_failure_not_retryable' });
  const job = await prisma.job.findUnique({ where: { id: failure.jobId } });
  if (!job) throw Object.assign(new Error('Job not found.'), { statusCode: 404 });
  await prisma.imageProcessingFailure.update({ where: { id: failure.id }, data: { attempts: { increment: 1 }, resolvedAt: new Date() } });
  if (job.status === 'completed') return processCompletedImageJob(job, job.output, { force: true });
  return retryJob(job.id, { admin: true, reason: 'image_processing_retry' });
}

export async function getImageWorkerStats() {
  const [logs, failures, pending, processed] = await Promise.all([
    prisma.imageWorkerLog?.count().catch(() => 0),
    prisma.imageProcessingFailure?.count({ where: { resolvedAt: null } }).catch(() => 0),
    prisma.imageGeneration?.count({ where: { status: { in: ['queued', 'running'] } } }).catch(() => 0),
    prisma.imageGenerationOutput?.count().catch(() => 0)
  ]);
  return { logs, failures, pending, processed };
}
