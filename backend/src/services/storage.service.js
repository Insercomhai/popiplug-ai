import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../db/prisma.js';
import { hashAnalyticsValue } from './analytics.service.js';

export const storageDir = process.env.STORAGE_LOCAL_PATH || process.env.STORAGE_DIR || path.resolve('storage');
export const uploadDir = path.join(storageDir, 'uploads');
export const renderDir = path.join(storageDir, 'renders');
export const tempDir = path.join(storageDir, 'temp');
export const mediaDir = path.join(storageDir, 'media');

const allowedMimeTypes = new Set(['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/wav','audio/ogg','application/pdf','application/zip','application/json','text/plain','text/markdown']);
const allowedExtensions = new Set(['.png','.jpg','.jpeg','.webp','.gif','.mp4','.webm','.mp3','.wav','.ogg','.pdf','.zip','.json','.txt','.md']);
const visibilities = new Set(['private','public','unlisted','marketplace','community','admin_only']);

export async function ensureStorage() {
  await Promise.all([uploadDir, renderDir, tempDir, mediaDir].map((dir) => fs.mkdir(dir, { recursive: true })));
}

export function getStorageConfig() {
  return {
    provider: process.env.STORAGE_PROVIDER || 'local',
    localPath: storageDir,
    publicBaseUrl: process.env.STORAGE_PUBLIC_BASE_URL || '/storage',
    signedUrlExpiresSeconds: Number(process.env.MEDIA_SIGNED_URL_EXPIRES_SECONDS || 900),
    maxUploadBytes: Number(process.env.MEDIA_MAX_UPLOAD_MB || process.env.MAX_UPLOAD_MB || 250) * 1024 * 1024,
    thumbnailsEnabled: String(process.env.MEDIA_ENABLE_THUMBNAILS || 'true') === 'true',
    trashEnabled: String(process.env.MEDIA_ENABLE_TRASH || 'true') === 'true'
  };
}

export async function checkStorage() {
  try {
    await ensureStorage();
    await fs.access(uploadDir); await fs.access(renderDir); await fs.access(tempDir); await fs.access(mediaDir);
    return 'ok';
  } catch {
    return 'error';
  }
}

export function safeExt(name = '') {
  return path.extname(String(name)).toLowerCase();
}

export function validateUpload({ originalName, mimeType, sizeBytes }) {
  const ext = safeExt(originalName);
  if (!allowedExtensions.has(ext)) throw Object.assign(new Error(`File extension not allowed: ${ext}`), { statusCode: 400, code: 'invalid_extension' });
  if (!allowedMimeTypes.has(String(mimeType || '').toLowerCase())) throw Object.assign(new Error(`MIME type not allowed: ${mimeType}`), { statusCode: 400, code: 'invalid_mime_type' });
  if (Number(sizeBytes || 0) <= 0 || Number(sizeBytes || 0) > getStorageConfig().maxUploadBytes) throw Object.assign(new Error('File size exceeds upload limit.'), { statusCode: 400, code: 'invalid_file_size' });
  return { ext, mimeType: String(mimeType).toLowerCase() };
}

export async function checksumFile(filePath) {
  const data = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function storageKeyFor({ ownerId, kind, fileName }) {
  const clean = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${ownerId}/${kind || 'upload'}/${crypto.randomUUID()}-${clean}`;
}

export async function ensureStorageProvider() {
  if (!prisma.storageProvider) return null;
  const config = getStorageConfig();
  return prisma.storageProvider.upsert({ where: { code: config.provider }, update: { type: config.provider, status: 'active', config: { publicBaseUrl: config.publicBaseUrl } }, create: { code: config.provider, name: `${config.provider} storage`, type: config.provider, config: { publicBaseUrl: config.publicBaseUrl } } }).catch(() => null);
}

export async function putLocalFile({ sourcePath, storageKey, preserveSource = false }) {
  await ensureStorage();
  const target = path.resolve(mediaDir, storageKey);
  if (!target.startsWith(path.resolve(mediaDir))) throw Object.assign(new Error('Invalid storage key.'), { statusCode: 400, code: 'path_traversal_blocked' });
  await fs.mkdir(path.dirname(target), { recursive: true });
  if (preserveSource) await fs.copyFile(sourcePath, target);
  else await fs.rename(sourcePath, target).catch(async () => { await fs.copyFile(sourcePath, target); await fs.unlink(sourcePath).catch(() => null); });
  return target;
}

export async function createMediaFileFromUpload({ file, userId, body = {}, req = null }) {
  if (!userId) throw Object.assign(new Error('Login required for media upload.'), { statusCode: 401 });
  const { ext, mimeType } = validateUpload({ originalName: file.originalname, mimeType: file.mimetype, sizeBytes: file.size });
  const checksum = await checksumFile(file.path);
  const duplicate = await prisma.mediaFile?.findFirst({ where: { ownerId: userId, checksum, deletedAt: null } }).catch(() => null);
  if (duplicate && String(body.allowDuplicate || 'false') !== 'true') return { file: duplicate, duplicate: true };
  const visibility = visibilities.has(body.visibility) ? body.visibility : 'private';
  const storageKey = storageKeyFor({ ownerId: userId, kind: body.kind || 'upload', fileName: file.originalname });
  await putLocalFile({ sourcePath: file.path, storageKey, preserveSource: body.preserveSource === true || body.preserveSource === "true" });
  const provider = await ensureStorageProvider();
  const publicUrl = visibility === 'public' ? `${getStorageConfig().publicBaseUrl}/media/${storageKey.replaceAll('\\','/')}` : null;
  const media = await prisma.mediaFile.create({ data: { ownerId: userId, folderId: body.folderId || null, providerId: provider?.id || null, originalName: file.originalname, fileName: path.basename(storageKey), storageKey: storageKey.replaceAll('\\','/'), url: publicUrl, mimeType, extension: ext, sizeBytes: file.size, checksum, kind: body.kind || 'upload', visibility, metadata: { malwareScan: 'placeholder_pending', source: body.source || 'upload' } } });
  await prisma.mediaVersion?.create({ data: { fileId: media.id, version: 1, storageKey: media.storageKey, sizeBytes: media.sizeBytes, checksum } }).catch(() => null);
  await createFallbackThumbnail(media).catch(() => null);
  await logMediaAccess({ fileId: media.id, userId, action: 'upload', req });
  return { file: media, duplicate: false };
}

export async function createFallbackThumbnail(media) {
  if (!getStorageConfig().thumbnailsEnabled || !prisma.mediaThumbnail) return null;
  return prisma.mediaThumbnail.create({ data: { fileId: media.id, kind: 'fallback', storageKey: `thumbnails/${media.id}.json`, url: null, status: 'fallback' } });
}

export function signMediaUrl(file, { userId = null, action = 'download', expiresSeconds = null } = {}) {
  const expires = Math.floor(Date.now() / 1000) + Number(expiresSeconds || getStorageConfig().signedUrlExpiresSeconds);
  const payload = `${file.id}.${userId || 'public'}.${action}.${expires}`;
  const secret = process.env.MEDIA_SIGNING_SECRET || process.env.JWT_SECRET || 'popiplug-media-dev-secret';
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `/api/media/files/${file.id}/download-url?expires=${expires}&signature=${sig}&action=${action}`;
}

export function verifyMediaSignature(fileId, userId, action, expires, signature) {
  if (!expires || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  const secret = process.env.MEDIA_SIGNING_SECRET || process.env.JWT_SECRET || 'popiplug-media-dev-secret';
  const payload = `${fileId}.${userId || 'public'}.${action}.${expires}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature || '')));
}

export async function canAccessMedia(file, user, { admin = false } = {}) {
  if (!file || file.deletedAt) return false;
  if (admin) return true;
  if (file.visibility === 'public' || file.visibility === 'unlisted') return true;
  return Boolean(user?.id && file.ownerId === user.id);
}

export async function logMediaAccess({ fileId = null, userId = null, action, req = null, metadata = {} }) {
  return prisma.mediaAccessLog?.create({ data: { fileId, userId, action, ipHash: hashAnalyticsValue(req?.ip || null), userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 240) || null, metadata } }).catch(() => null);
}

export async function getMediaUsage(userId) {
  const [files, bytes] = await Promise.all([prisma.mediaFile.count({ where: { ownerId: userId, deletedAt: null } }).catch(() => 0), prisma.mediaFile.aggregate({ where: { ownerId: userId, deletedAt: null }, _sum: { sizeBytes: true } }).catch(() => null)]);
  return { files, bytes: Number(bytes?._sum?.sizeBytes || 0), quotaBytes: Number(process.env.MEDIA_USER_QUOTA_MB || 10240) * 1024 * 1024 };
}


async function triggerMediaProcessing(file, options = {}) {
  if (!file || String(process.env.MEDIA_PROCESSING_ENABLED || 'true') !== 'true') return null;
  return import('./media-processor.service.js').then(({ enqueueMediaProcessing }) => enqueueMediaProcessing(file, options)).catch(() => null);
}
export const supportedStorageProviders = ['local', 's3', 'r2', 'minio', 'gcs', 'azure'];


export async function createMediaFileRecord({ userId, originalName, storageKey, url = null, mimeType = 'application/octet-stream', sizeBytes = 0, kind = 'generated', visibility = 'private', metadata = {} }) {
  if (!userId || !prisma.mediaFile) return null;
  const ext = safeExt(originalName || storageKey) || '.bin';
  const provider = await ensureStorageProvider();
  const file = await prisma.mediaFile.create({ data: { ownerId: userId, providerId: provider?.id || null, originalName: originalName || path.basename(storageKey), fileName: path.basename(storageKey), storageKey, url: visibility === 'public' ? url : null, mimeType, extension: ext, sizeBytes: Number(sizeBytes || 0), kind, visibility, metadata } });
  await createFallbackThumbnail(file).catch(() => null);
  return file;
}
