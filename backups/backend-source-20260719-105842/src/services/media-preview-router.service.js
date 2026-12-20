import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../db/prisma.js';
import { extractAudioAssets, extractVideoAssets, renderPdfAssets } from './native-media-extraction.service.js';
import { ensureStorage, mediaDir, putLocalFile, storageKeyFor, tempDir, validateUpload } from './storage.service.js';

export const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);
export const AUDIO_MIME_TYPES = new Set(['audio/mpeg', 'audio/wav', 'audio/ogg']);
export const DOCUMENT_MIME_TYPES = new Set(['application/pdf']);
export const AVATAR_KINDS = new Set(['avatar', 'talking-avatar', 'profile-avatar', 'generated-avatar']);

function mediaProcessingConfig() {
  return {
    maxProcessingBytes: Number(process.env.MEDIA_MAX_PROCESSING_MB || process.env.MEDIA_MAX_UPLOAD_MB || 250) * 1024 * 1024
  };
}

function mediaPathFor(file) {
  const target = path.resolve(mediaDir, String(file.storageKey || ''));
  const root = path.resolve(mediaDir);
  if (!target.startsWith(root)) throw Object.assign(new Error('Invalid media storage key.'), { statusCode: 400, code: 'path_traversal_blocked' });
  return target;
}

async function logMediaProcessing({ fileId = null, jobId = null, level = 'info', event, message = null, metadata = {} }) {
  return prisma.mediaProcessingLog?.create({ data: { fileId, jobId, level, event, message, metadata } }).catch(() => null);
}

function ensureOwnerAndSize(file) {
  if (!file?.ownerId) throw Object.assign(new Error('Media file must have an owner.'), { statusCode: 400, code: 'media_owner_required' });
  validateUpload({ originalName: file.originalName || file.fileName || file.storageKey, mimeType: file.mimeType, sizeBytes: file.sizeBytes });
  if (Number(file.sizeBytes || 0) > mediaProcessingConfig().maxProcessingBytes) throw Object.assign(new Error('File exceeds media processing size limit.'), { statusCode: 400, code: 'media_processing_too_large' });
}

function xmlEscape(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function getPreviewRoute(file = {}) {
  const mime = String(file.mimeType || '').toLowerCase();
  const kind = String(file.kind || '').toLowerCase();
  if (AVATAR_KINDS.has(kind)) return 'avatar';
  if (VIDEO_MIME_TYPES.has(mime)) return 'video';
  if (AUDIO_MIME_TYPES.has(mime)) return 'audio';
  if (DOCUMENT_MIME_TYPES.has(mime)) return 'document';
  if (mime.startsWith('image/') && kind.includes('avatar')) return 'avatar';
  return null;
}

export function parsePdfPageCount(buffer) {
  const text = buffer.toString('latin1');
  const matches = text.match(/\/Type\s*\/Page\b/g) || [];
  return Math.max(0, matches.length);
}

export function buildWaveformSamples(buffer, buckets = 64) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || '');
  if (!bytes.length) return Array.from({ length: buckets }, () => 0);
  const size = Math.max(1, Math.floor(bytes.length / buckets));
  return Array.from({ length: buckets }, (_, index) => {
    const slice = bytes.subarray(index * size, Math.min(bytes.length, (index + 1) * size));
    if (!slice.length) return 0;
    const avg = slice.reduce((sum, value) => sum + Math.abs(value - 128), 0) / slice.length;
    return Number(Math.min(1, avg / 128).toFixed(4));
  });
}

async function writePreviewAsset({ file, type, extension = '.svg', mimeType = 'image/svg+xml', content }) {
  await ensureStorage();
  await fs.mkdir(tempDir, { recursive: true });
  const tempPath = path.join(tempDir, `media-preview-${crypto.randomUUID()}${extension}`);
  await fs.writeFile(tempPath, content);
  const storageKey = storageKeyFor({ ownerId: file.ownerId, kind: 'preview', fileName: `${file.id}-${type}${extension}` });
  const finalPath = await putLocalFile({ sourcePath: tempPath, storageKey });
  const stat = await fs.stat(finalPath);
  return { storageKey: storageKey.replaceAll('\\', '/'), mimeType, sizeBytes: stat.size };
}

async function upsertMetadata(file, key, value) {
  await prisma.mediaMetadata?.upsert({ where: { fileId_key: { fileId: file.id, key } }, update: { value }, create: { fileId: file.id, key, value } }).catch(() => null);
  return value;
}

async function createTransform(file, { type, storageKey, mimeType, sizeBytes, width = null, height = null, parameters = {}, metadata = {} }) {
  return prisma.mediaTransform?.create({ data: { fileId: file.id, ownerId: file.ownerId, type, status: 'completed', sourceKey: file.storageKey, storageKey, mimeType, width, height, sizeBytes, parameters, metadata, completedAt: new Date() } });
}

async function createThumbnail(file, { kind, storageKey, width, height }) {
  const existing = await prisma.mediaThumbnail?.findFirst({ where: { fileId: file.id, kind } }).catch(() => null);
  const data = { storageKey, url: null, width, height, status: 'ready' };
  return existing ? prisma.mediaThumbnail.update({ where: { id: existing.id }, data }) : prisma.mediaThumbnail?.create({ data: { fileId: file.id, kind, ...data } });
}

export async function processVideoPreview(file, { force = false } = {}) {
  ensureOwnerAndSize(file);
  if (!VIDEO_MIME_TYPES.has(String(file.mimeType || '').toLowerCase())) throw Object.assign(new Error('Unsupported video preview type.'), { statusCode: 400, code: 'unsupported_video_type' });
  const result = await extractVideoAssets(file, { force });
  await logMediaProcessing({ fileId: file.id, event: 'media.video.native_extraction.completed', metadata: { posterId: result.poster?.id || null, clipId: result.previewClip?.id || null, frameCount: result.frames?.length || 0 } });
  return result;
}

export async function processAudioWaveform(file, { force = false } = {}) {
  ensureOwnerAndSize(file);
  if (!AUDIO_MIME_TYPES.has(String(file.mimeType || '').toLowerCase())) throw Object.assign(new Error('Unsupported audio preview type.'), { statusCode: 400, code: 'unsupported_audio_type' });
  const result = await extractAudioAssets(file, { force });
  await logMediaProcessing({ fileId: file.id, event: 'media.audio.native_extraction.completed', metadata: { waveformId: result.waveform?.id || null, previewId: result.preview?.id || null } });
  return result;
}

export async function processAvatarPreview(file, { force = false } = {}) {
  ensureOwnerAndSize(file);
  const metadata = await upsertMetadata(file, 'avatar', { kind: file.kind, profilePreview: true, talkingAvatarThumbnail: String(file.kind || '').includes('talking'), generated: String(file.kind || '').includes('generated'), width: file.width || null, height: file.height || null, extractedAt: new Date().toISOString() });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="64" fill="#eef2ff"/><circle cx="256" cy="190" r="92" fill="#4f46e5"/><path d="M96 442c24-94 92-140 160-140s136 46 160 140" fill="#6366f1"/><text x="256" y="474" text-anchor="middle" font-family="Arial" font-size="26" fill="#312e81">Avatar</text></svg>`;
  const asset = await writePreviewAsset({ file, type: 'avatar-preview', content: svg });
  const transform = await createTransform(file, { type: 'avatar_preview', ...asset, width: 512, height: 512, metadata });
  await createThumbnail(file, { kind: 'avatar', storageKey: asset.storageKey, width: 512, height: 512 });
  await logMediaProcessing({ fileId: file.id, event: 'media.avatar.preview.generated', metadata: { transformId: transform?.id || null } });
  return { metadata, preview: transform };
}

export async function processDocumentPreview(file, { force = false } = {}) {
  ensureOwnerAndSize(file);
  if (!DOCUMENT_MIME_TYPES.has(String(file.mimeType || '').toLowerCase())) throw Object.assign(new Error('Unsupported document preview type.'), { statusCode: 400, code: 'unsupported_document_type' });
  const result = await renderPdfAssets(file, { force });
  await logMediaProcessing({ fileId: file.id, event: 'media.document.native_extraction.completed', metadata: { previewCount: result.previews?.length || 0, pageCount: result.metadata?.pageCount || null } });
  return result;
}

export async function processMediaPreview(file, options = {}) {
  const route = getPreviewRoute(file);
  if (route === 'video') return { route, ...(await processVideoPreview(file, options)) };
  if (route === 'audio') return { route, ...(await processAudioWaveform(file, options)) };
  if (route === 'avatar') return { route, ...(await processAvatarPreview(file, options)) };
  if (route === 'document') return { route, ...(await processDocumentPreview(file, options)) };
  throw Object.assign(new Error('No media preview processor supports this file.'), { statusCode: 400, code: 'unsupported_preview_type' });
}

export async function getMediaPreview(file) {
  const route = getPreviewRoute(file);
  const types = route === 'video' ? ['video_poster', 'video_preview_frame', 'video_preview_clip'] : route === 'audio' ? ['audio_waveform', 'audio_preview_clip'] : route === 'document' ? ['document_preview'] : route === 'avatar' ? ['avatar_preview'] : ['preview'];
  const transforms = await prisma.mediaTransform.findMany({ where: { fileId: file.id, type: { in: types } }, orderBy: { createdAt: 'desc' } });
  const metadata = await prisma.mediaMetadata.findMany({ where: { fileId: file.id, key: { in: [route, 'preview'].filter(Boolean) } } });
  return { route, transforms, metadata };
}

export const VideoPreviewProcessor = { processVideoPreview };
export const AudioWaveformProcessor = { processAudioWaveform, buildWaveformSamples };
export const AvatarPreviewProcessor = { processAvatarPreview };
export const DocumentPreviewProcessor = { processDocumentPreview, parsePdfPageCount };
export const MediaPreviewRouter = { getPreviewRoute, processMediaPreview, getMediaPreview };
