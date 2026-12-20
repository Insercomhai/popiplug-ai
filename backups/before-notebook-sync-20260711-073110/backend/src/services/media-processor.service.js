import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { prisma } from '../db/prisma.js';
import { ensureStorage, getStorageConfig, mediaDir, putLocalFile, storageKeyFor, tempDir, validateUpload, checksumFile } from './storage.service.js';
import { emitJobNotification } from './notification.service.js';
import { getPreviewRoute, processMediaPreview } from './media-preview-router.service.js';

export const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
export const THUMBNAIL_PRESETS = { tiny: 96, small: 256, medium: 512, large: 1024 };

export function mediaProcessingConfig() {
  return {
    enabled: String(process.env.MEDIA_PROCESSING_ENABLED || 'true') === 'true',
    provider: process.env.MEDIA_PROCESSING_PROVIDER || 'sharp',
    thumbnailsEnabled: String(process.env.MEDIA_THUMBNAILS_ENABLED || process.env.MEDIA_ENABLE_THUMBNAILS || 'true') === 'true',
    thumbnailSizes: parseThumbnailSizes(process.env.MEDIA_THUMBNAIL_SIZES),
    optimizationEnabled: String(process.env.MEDIA_OPTIMIZATION_ENABLED || 'true') === 'true',
    stripExif: String(process.env.MEDIA_STRIP_EXIF || 'true') === 'true',
    convertWebp: String(process.env.MEDIA_CONVERT_WEBP || 'false') === 'true',
    maxProcessingBytes: Number(process.env.MEDIA_MAX_PROCESSING_MB || process.env.MEDIA_MAX_UPLOAD_MB || 250) * 1024 * 1024,
    timeoutMs: Number(process.env.MEDIA_PROCESSING_TIMEOUT_SECONDS || 60) * 1000,
    allowUpscale: String(process.env.MEDIA_THUMBNAIL_ALLOW_UPSCALE || 'false') === 'true'
  };
}

export function parseThumbnailSizes(value = '') {
  const selected = String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
  const names = selected.length ? selected : Object.keys(THUMBNAIL_PRESETS);
  return names.reduce((acc, name) => {
    if (THUMBNAIL_PRESETS[name]) acc[name] = THUMBNAIL_PRESETS[name];
    return acc;
  }, {});
}

export function assertProcessableImage(file) {
  if (!file?.ownerId) throw Object.assign(new Error('Media file must have an owner.'), { statusCode: 400, code: 'media_owner_required' });
  if (!IMAGE_MIME_TYPES.has(String(file.mimeType || '').toLowerCase())) throw Object.assign(new Error('Only safe image files can be processed.'), { statusCode: 400, code: 'unsupported_media_type' });
  validateUpload({ originalName: file.originalName || file.fileName || file.storageKey, mimeType: file.mimeType, sizeBytes: file.sizeBytes });
  if (Number(file.sizeBytes || 0) > mediaProcessingConfig().maxProcessingBytes) throw Object.assign(new Error('File exceeds media processing size limit.'), { statusCode: 400, code: 'media_processing_too_large' });
  return true;
}

export function mediaPathFor(file) {
  const target = path.resolve(mediaDir, String(file.storageKey || ''));
  const root = path.resolve(mediaDir);
  if (!target.startsWith(root)) throw Object.assign(new Error('Invalid media storage key.'), { statusCode: 400, code: 'path_traversal_blocked' });
  return target;
}

export async function logMediaProcessing({ fileId = null, jobId = null, level = 'info', event, message = null, metadata = {} }) {
  return prisma.mediaProcessingLog?.create({ data: { fileId, jobId, level, event, message, metadata } }).catch(() => null);
}

export async function recordMediaProcessingFailure({ fileId = null, jobId = null, code = null, message, retryable = true, metadata = {} }) {
  await logMediaProcessing({ fileId, jobId, level: 'error', event: 'media.processing.failed', message, metadata: { code, ...metadata } });
  return prisma.mediaProcessingFailure?.create({ data: { fileId, jobId, code, message: String(message || 'Media processing failed').slice(0, 1000), retryable, attempts: Number(metadata.attempts || 0), metadata } }).catch(() => null);
}

async function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('Media processing timed out.'), { code: 'media_processing_timeout' })), timeoutMs); });
  try { return await Promise.race([promise, timeout]); }
  finally { clearTimeout(timer); }
}


export async function probeImageFile(filePath) {
  const metadata = await sharp(filePath).metadata();
  return { width: metadata.width || null, height: metadata.height || null, format: metadata.format || null, hasAlpha: Boolean(metadata.hasAlpha) };
}
export async function extractImageMetadata(file) {
  assertProcessableImage(file);
  const inputPath = mediaPathFor(file);
  const metadata = await sharp(inputPath, { limitInputPixels: Number(process.env.MEDIA_MAX_INPUT_PIXELS || 268402689) }).metadata();
  const checksum = file.checksum || await checksumFile(inputPath).catch(() => null);
  const result = {
    width: metadata.width || null,
    height: metadata.height || null,
    format: metadata.format || null,
    space: metadata.space || null,
    channels: metadata.channels || null,
    density: metadata.density || null,
    hasAlpha: Boolean(metadata.hasAlpha),
    orientation: metadata.orientation || null,
    sizeBytes: Number(file.sizeBytes || 0),
    checksum,
    extractedAt: new Date().toISOString()
  };
  await prisma.mediaMetadata?.upsert({ where: { fileId_key: { fileId: file.id, key: 'image' } }, update: { value: result }, create: { fileId: file.id, key: 'image', value: result } }).catch(() => null);
  await prisma.mediaFile.update({ where: { id: file.id }, data: { width: result.width, height: result.height, checksum: checksum || file.checksum, metadata: { ...(file.metadata || {}), processing: { ...(file.metadata?.processing || {}), metadata: 'completed', processedAt: new Date().toISOString() } } } }).catch(() => null);
  return result;
}

function outputExtension({ mimeType, webp = false }) {
  if (webp) return { ext: '.webp', mimeType: 'image/webp' };
  if (mimeType === 'image/jpeg') return { ext: '.jpg', mimeType };
  if (mimeType === 'image/png') return { ext: '.png', mimeType };
  if (mimeType === 'image/webp') return { ext: '.webp', mimeType };
  return { ext: '.jpg', mimeType: 'image/jpeg' };
}

async function saveSharpOutput({ pipeline, ownerId, kind, fileName }) {
  await ensureStorage();
  await fs.mkdir(tempDir, { recursive: true });
  const tempPath = path.join(tempDir, `media-processing-${crypto.randomUUID()}-${fileName}`);
  await pipeline.toFile(tempPath);
  const storageKey = storageKeyFor({ ownerId, kind, fileName });
  const finalPath = await putLocalFile({ sourcePath: tempPath, storageKey });
  const stat = await fs.stat(finalPath);
  return { storageKey: storageKey.replaceAll('\\', '/'), sizeBytes: stat.size };
}

export async function generateThumbnails(file, { force = false } = {}) {
  const config = mediaProcessingConfig();
  if (!config.thumbnailsEnabled) return [];
  assertProcessableImage(file);
  const inputPath = mediaPathFor(file);
  const metadata = await sharp(inputPath).metadata();
  const results = [];
  for (const [kind, size] of Object.entries(config.thumbnailSizes)) {
    const existing = await prisma.mediaThumbnail?.findFirst({ where: { fileId: file.id, kind } }).catch(() => null);
    if (existing && existing.status === 'ready' && !force) { results.push(existing); continue; }
    const maxOriginal = Math.max(Number(metadata.width || 0), Number(metadata.height || 0));
    const targetSize = config.allowUpscale ? size : Math.min(size, maxOriginal || size);
    const output = outputExtension({ mimeType: file.mimeType, webp: config.convertWebp });
    let pipeline = sharp(inputPath).rotate().resize({ width: targetSize, height: targetSize, fit: 'inside', withoutEnlargement: !config.allowUpscale });
    if (output.mimeType === 'image/webp') pipeline = pipeline.webp({ quality: Number(process.env.MEDIA_THUMBNAIL_QUALITY || 82) });
    else if (output.mimeType === 'image/png') pipeline = pipeline.png({ compressionLevel: 9 });
    else pipeline = pipeline.jpeg({ quality: Number(process.env.MEDIA_THUMBNAIL_QUALITY || 82), mozjpeg: true });
    if (!config.stripExif) pipeline = pipeline.keepMetadata();
    const saved = await saveSharpOutput({ pipeline, ownerId: file.ownerId, kind: 'thumbnail', fileName: `${file.id}-${kind}${output.ext}` });
    const savedMeta = await sharp(path.resolve(mediaDir, saved.storageKey)).metadata().catch(() => ({}));
    const data = { storageKey: saved.storageKey, url: null, width: savedMeta.width || null, height: savedMeta.height || null, status: 'ready' };
    const thumb = existing ? await prisma.mediaThumbnail.update({ where: { id: existing.id }, data }) : await prisma.mediaThumbnail.create({ data: { fileId: file.id, kind, ...data } });
    await prisma.mediaTransform?.create({ data: { fileId: file.id, ownerId: file.ownerId, type: `thumbnail:${kind}`, status: 'completed', sourceKey: file.storageKey, storageKey: saved.storageKey, mimeType: output.mimeType, width: data.width, height: data.height, sizeBytes: saved.sizeBytes, parameters: { size, preserveAspectRatio: true, allowUpscale: config.allowUpscale }, metadata: { provider: config.provider }, completedAt: new Date() } }).catch(() => null);
    results.push(thumb);
  }
  await logMediaProcessing({ fileId: file.id, event: 'media.thumbnails.generated', metadata: { count: results.length } });
  return results;
}

export async function optimizeImage(file, { force = false, format = null } = {}) {
  const config = mediaProcessingConfig();
  if (!config.optimizationEnabled) return null;
  assertProcessableImage(file);
  const existing = await prisma.mediaTransform?.findFirst({ where: { fileId: file.id, type: 'optimized', status: 'completed' }, orderBy: { createdAt: 'desc' } }).catch(() => null);
  if (existing && !force) return existing;
  const inputPath = mediaPathFor(file);
  const useWebp = String(format || '').toLowerCase() === 'webp' || config.convertWebp;
  const output = outputExtension({ mimeType: file.mimeType, webp: useWebp });
  let pipeline = sharp(inputPath).rotate();
  if (output.mimeType === 'image/webp') pipeline = pipeline.webp({ quality: Number(process.env.MEDIA_OPTIMIZATION_QUALITY || 84) });
  else if (output.mimeType === 'image/png') pipeline = pipeline.png({ compressionLevel: 9 });
  else pipeline = pipeline.jpeg({ quality: Number(process.env.MEDIA_OPTIMIZATION_QUALITY || 84), mozjpeg: true });
  if (!config.stripExif) pipeline = pipeline.keepMetadata();
  const saved = await saveSharpOutput({ pipeline, ownerId: file.ownerId, kind: 'optimized', fileName: `${file.id}-optimized${output.ext}` });
  const meta = await sharp(path.resolve(mediaDir, saved.storageKey)).metadata().catch(() => ({}));
  const transform = await prisma.mediaTransform.create({ data: { fileId: file.id, ownerId: file.ownerId, type: 'optimized', status: 'completed', sourceKey: file.storageKey, storageKey: saved.storageKey, mimeType: output.mimeType, width: meta.width || file.width || null, height: meta.height || file.height || null, sizeBytes: saved.sizeBytes, parameters: { stripExif: config.stripExif, convertWebp: useWebp }, metadata: { provider: config.provider }, completedAt: new Date() } });
  await logMediaProcessing({ fileId: file.id, event: 'media.optimized', metadata: { transformId: transform.id, sizeBytes: saved.sizeBytes } });
  return transform;
}

export async function createMediaTransform(file, { type = 'preview', width = null, height = null, format = null, force = false } = {}) {
  assertProcessableImage(file);
  if (type === 'optimized') return optimizeImage(file, { force, format });
  const inputPath = mediaPathFor(file);
  const output = outputExtension({ mimeType: file.mimeType, webp: String(format || '').toLowerCase() === 'webp' });
  let pipeline = sharp(inputPath).rotate();
  if (width || height) pipeline = pipeline.resize({ width: Number(width) || null, height: Number(height) || null, fit: 'inside', withoutEnlargement: !mediaProcessingConfig().allowUpscale });
  if (output.mimeType === 'image/webp') pipeline = pipeline.webp({ quality: 84 });
  else if (output.mimeType === 'image/png') pipeline = pipeline.png({ compressionLevel: 9 });
  else pipeline = pipeline.jpeg({ quality: 84, mozjpeg: true });
  const saved = await saveSharpOutput({ pipeline, ownerId: file.ownerId, kind: 'transform', fileName: `${file.id}-${type}${output.ext}` });
  const meta = await sharp(path.resolve(mediaDir, saved.storageKey)).metadata().catch(() => ({}));
  return prisma.mediaTransform.create({ data: { fileId: file.id, ownerId: file.ownerId, type, status: 'completed', sourceKey: file.storageKey, storageKey: saved.storageKey, mimeType: output.mimeType, width: meta.width || null, height: meta.height || null, sizeBytes: saved.sizeBytes, parameters: { width, height, format }, completedAt: new Date() } });
}

export async function processMediaFile(fileOrId, { type = 'full', force = false, source = 'manual', notify = false, jobId = null } = {}) {
  const file = typeof fileOrId === 'string' ? await prisma.mediaFile.findUnique({ where: { id: fileOrId } }) : fileOrId;
  if (!file) throw Object.assign(new Error('Media file not found.'), { statusCode: 404 });
  if (!mediaProcessingConfig().enabled) return { file, skipped: true };
  const previewRoute = getPreviewRoute(file);
  const isImage = IMAGE_MIME_TYPES.has(String(file.mimeType || '').toLowerCase());

  if (!isImage || previewRoute === 'avatar') {
    const activePreview = await prisma.mediaProcessingJob?.findFirst({ where: { fileId: file.id, status: { in: ['queued', 'running'] } } }).catch(() => null);
    if (activePreview && activePreview.id !== jobId && !force) throw Object.assign(new Error('Media processing is already queued or running.'), { statusCode: 409, code: 'media_processing_duplicate' });
    const previewJob = jobId
      ? await prisma.mediaProcessingJob?.update({ where: { id: jobId }, data: { status: 'running', attempts: { increment: 1 }, startedAt: new Date(), input: { source, force, previewRoute } } }).catch(() => null)
      : await prisma.mediaProcessingJob?.create({ data: { fileId: file.id, ownerId: file.ownerId, type: previewRoute || 'preview', status: 'running', priority: source === 'image_worker' ? 'high' : 'normal', attempts: 1, startedAt: new Date(), input: { source, force, previewRoute } } }).catch(() => null);
    await logMediaProcessing({ fileId: file.id, jobId: previewJob?.id || null, event: 'media.preview.processing.started', metadata: { type, source, previewRoute } });
    try {
      const preview = await withTimeout(processMediaPreview(file, { force }), mediaProcessingConfig().timeoutMs);
      const updated = await prisma.mediaFile.update({ where: { id: file.id }, data: { status: 'processed', metadata: { ...(file.metadata || {}), processing: { status: 'completed', source, previewRoute, processedAt: new Date().toISOString() } } } });
      if (previewJob) await prisma.mediaProcessingJob.update({ where: { id: previewJob.id }, data: { status: 'completed', result: { previewRoute }, completedAt: new Date() } }).catch(() => null);
      await logMediaProcessing({ fileId: file.id, jobId: previewJob?.id || null, event: 'media.preview.processing.completed', metadata: { previewRoute } });
      if (notify) await emitJobNotification({ id: file.id, userId: file.ownerId, type: 'media-processing', status: 'completed' }, 'media.preview.completed', { fileId: file.id, previewRoute }).catch(() => null);
      return { file: updated, preview, job: previewJob };
    } catch (error) {
      if (previewJob) await prisma.mediaProcessingJob.update({ where: { id: previewJob.id }, data: { status: 'failed', error: String(error.message || error).slice(0, 1000), completedAt: new Date() } }).catch(() => null);
      await prisma.mediaFile.update({ where: { id: file.id }, data: { status: 'processing_failed', metadata: { ...(file.metadata || {}), processing: { status: 'failed', code: error.code || null, message: error.message || String(error), failedAt: new Date().toISOString() } } } }).catch(() => null);
      await recordMediaProcessingFailure({ fileId: file.id, jobId: previewJob?.id || null, code: error.code || 'media_preview_failed', message: error.message || String(error), retryable: true, metadata: { source, previewRoute } });
      throw error;
    }
  }

  assertProcessableImage(file);
  const active = await prisma.mediaProcessingJob?.findFirst({ where: { fileId: file.id, status: { in: ['queued', 'running'] } } }).catch(() => null);
  if (active && active.id !== jobId && !force) throw Object.assign(new Error('Media processing is already queued or running.'), { statusCode: 409, code: 'media_processing_duplicate' });
  const job = jobId
    ? await prisma.mediaProcessingJob?.update({ where: { id: jobId }, data: { status: 'running', attempts: { increment: 1 }, startedAt: new Date(), input: { source, force } } }).catch(() => null)
    : await prisma.mediaProcessingJob?.create({ data: { fileId: file.id, ownerId: file.ownerId, type, status: 'running', priority: source === 'image_worker' ? 'high' : 'normal', attempts: 1, startedAt: new Date(), input: { source, force } } }).catch(() => null);
  await logMediaProcessing({ fileId: file.id, jobId: job?.id || null, event: 'media.processing.started', metadata: { type, source } });
  try {
    const result = await withTimeout((async () => {
      const metadata = await extractImageMetadata(file);
      const thumbnails = await generateThumbnails({ ...file, width: metadata.width, height: metadata.height }, { force });
      const optimized = await optimizeImage({ ...file, width: metadata.width, height: metadata.height }, { force });
      const updated = await prisma.mediaFile.update({ where: { id: file.id }, data: { status: 'processed', width: metadata.width, height: metadata.height, metadata: { ...(file.metadata || {}), processing: { status: 'completed', source, processedAt: new Date().toISOString(), thumbnails: thumbnails.length, optimizedTransformId: optimized?.id || null } } } });
      return { file: updated, metadata, thumbnails, optimized };
    })(), mediaProcessingConfig().timeoutMs);
    if (job) await prisma.mediaProcessingJob.update({ where: { id: job.id }, data: { status: 'completed', result: { thumbnailCount: result.thumbnails.length, optimizedTransformId: result.optimized?.id || null }, completedAt: new Date() } }).catch(() => null);
    await logMediaProcessing({ fileId: file.id, jobId: job?.id || null, event: 'media.processing.completed', metadata: { thumbnailCount: result.thumbnails.length } });
    if (notify) await emitJobNotification({ id: file.id, userId: file.ownerId, type: 'media-processing', status: 'completed' }, 'media.processing.completed', { fileId: file.id }).catch(() => null);
    return { ...result, job };
  } catch (error) {
    if (job) await prisma.mediaProcessingJob.update({ where: { id: job.id }, data: { status: 'failed', error: String(error.message || error).slice(0, 1000), completedAt: new Date() } }).catch(() => null);
    await prisma.mediaFile.update({ where: { id: file.id }, data: { status: 'processing_failed', metadata: { ...(file.metadata || {}), processing: { status: 'failed', code: error.code || null, message: error.message || String(error), failedAt: new Date().toISOString() } } } }).catch(() => null);
    await recordMediaProcessingFailure({ fileId: file.id, jobId: job?.id || null, code: error.code || 'media_processing_failed', message: error.message || String(error), retryable: true, metadata: { source } });
    throw error;
  }
}

export async function enqueueMediaProcessing(fileOrId, options = {}) {
  const config = mediaProcessingConfig();
  if (!config.enabled) return null;
  try { return await processMediaFile(fileOrId, options); }
  catch (error) { return { error: error.code || 'media_processing_failed', message: error.message }; }
}

export async function getMediaProcessingJob(id) {
  const job = await prisma.mediaProcessingJob.findUnique({ where: { id }, include: { file: { include: { thumbnails: true, transforms: true, metadataRecords: true } } } });
  if (!job) throw Object.assign(new Error('Processing job not found.'), { statusCode: 404 });
  return job;
}

export async function retryMediaProcessingJob(id) {
  const failure = await prisma.mediaProcessingFailure.findUnique({ where: { id } }).catch(() => null);
  const job = failure ? (failure.jobId ? await prisma.mediaProcessingJob.findUnique({ where: { id: failure.jobId } }) : null) : await prisma.mediaProcessingJob.findUnique({ where: { id } });
  const fileId = job?.fileId || failure?.fileId;
  if (!fileId) throw Object.assign(new Error('Processing job is not retryable.'), { statusCode: 400, code: 'media_processing_not_retryable' });
  if (failure) await prisma.mediaProcessingFailure.update({ where: { id: failure.id }, data: { attempts: { increment: 1 }, resolvedAt: new Date() } }).catch(() => null);
  return processMediaFile(fileId, { force: true, source: 'retry' });
}

export async function getMediaProcessingStats() {
  const [jobs, failures, thumbnails, transforms] = await Promise.all([
    prisma.mediaProcessingJob?.count().catch(() => 0),
    prisma.mediaProcessingFailure?.count({ where: { resolvedAt: null } }).catch(() => 0),
    prisma.mediaThumbnail?.count({ where: { status: 'ready' } }).catch(() => 0),
    prisma.mediaTransform?.count({ where: { status: 'completed' } }).catch(() => 0)
  ]);
  return { jobs, failures, thumbnails, transforms, config: mediaProcessingConfig() };
}

export const MediaProcessor = { processMediaFile, enqueueMediaProcessing, getMediaProcessingStats };
export const ThumbnailService = { generateThumbnails, THUMBNAIL_PRESETS };
export const ImageMetadataService = { extractImageMetadata };
export const ImageOptimizationService = { optimizeImage };
export const MediaTransformService = { createMediaTransform };
export const MediaProcessingQueue = { enqueueMediaProcessing, retryMediaProcessingJob, getMediaProcessingJob };