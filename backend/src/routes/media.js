import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth, optionalAuth, requireAdmin } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { createMediaFileFromUpload, getMediaUsage, logMediaAccess, mediaDir, signMediaUrl, canAccessMedia, verifyMediaSignature, supportedStorageProviders } from '../services/storage.service.js';
import { createMediaTransform, extractImageMetadata, generateThumbnails, getMediaProcessingJob, getMediaProcessingStats, optimizeImage, processMediaFile, retryMediaProcessingJob } from '../services/media-processor.service.js';
import { getMediaPreview, getPreviewRoute, processMediaPreview } from '../services/media-preview-router.service.js';
import { getWorkerHealth } from '../services/worker-health.service.js';

const router = Router();
const upload = multer({ dest: process.env.STORAGE_TEMP_PATH || path.join(process.env.STORAGE_LOCAL_PATH || process.env.STORAGE_DIR || 'storage', 'temp'), limits: { fileSize: Number(process.env.MEDIA_MAX_UPLOAD_MB || 250) * 1024 * 1024 } });

function listWhere(req) {
  const where = { deletedAt: req.query.trash === 'true' ? { not: null } : null };
  if (!req.query.admin) where.ownerId = req.user.id;
  if (req.query.kind) where.kind = String(req.query.kind);
  if (req.query.visibility) where.visibility = String(req.query.visibility);
  if (req.query.folderId) where.folderId = String(req.query.folderId);
  if (req.query.q) where.OR = [{ originalName: { contains: String(req.query.q), mode: 'insensitive' } }, { fileName: { contains: String(req.query.q), mode: 'insensitive' } }];
  return where;
}



router.get('/admin/health', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json(await getWorkerHealth()); } catch (error) { next(error); }
});
router.get('/admin/processing', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ stats: await getMediaProcessingStats(), jobs: await prisma.mediaProcessingJob.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200), include: { file: true } }), logs: await prisma.mediaProcessingLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }) }); } catch (error) { next(error); }
});

router.get('/admin/thumbnails', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ thumbnails: await prisma.mediaThumbnail.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200), include: { file: true } }) }); } catch (error) { next(error); }
});

router.get('/admin/failures', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ failures: await prisma.mediaProcessingFailure.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200), include: { file: true } }) }); } catch (error) { next(error); }
});

router.get('/admin/transforms', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ transforms: await prisma.mediaTransform.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200), include: { file: true } }) }); } catch (error) { next(error); }
});


router.get('/admin/video', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ files: await prisma.mediaFile.findMany({ where: { mimeType: { startsWith: 'video/' } }, include: { thumbnails: true, transforms: true, metadataRecords: true }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});

router.get('/admin/audio', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ files: await prisma.mediaFile.findMany({ where: { mimeType: { startsWith: 'audio/' } }, include: { transforms: true, metadataRecords: true }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});

router.get('/admin/documents', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ files: await prisma.mediaFile.findMany({ where: { mimeType: 'application/pdf' }, include: { thumbnails: true, transforms: true, metadataRecords: true }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});

router.get('/admin/previews', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ transforms: await prisma.mediaTransform.findMany({ where: { type: { in: ['video_poster', 'video_preview_clip', 'audio_waveform', 'avatar_preview', 'document_preview'] } }, include: { file: true }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});
async function ownedMedia(req, { admin = false } = {}) {
  const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id }, include: { thumbnails: true, transforms: true, metadataRecords: true, processingJobs: { orderBy: { createdAt: 'desc' }, take: 10 }, processingFailures: { orderBy: { createdAt: 'desc' }, take: 10 } } });
  if (!await canAccessMedia(file, req.user, { admin })) return null;
  return file;
}


router.post('/:id/preview', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.status(202).json(await processMediaPreview(file, { force: req.body.force === true }));
  } catch (error) { next(error); }
});

router.get('/:id/preview', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.json(await getMediaPreview(file));
  } catch (error) { next(error); }
});

router.get('/:id/waveform', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    const transform = await prisma.mediaTransform.findFirst({ where: { fileId: file.id, type: 'audio_waveform' }, orderBy: { createdAt: 'desc' } });
    res.json({ route: getPreviewRoute(file), waveform: transform });
  } catch (error) { next(error); }
});

router.get('/:id/poster', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    const poster = await prisma.mediaTransform.findFirst({ where: { fileId: file.id, type: 'video_poster' }, orderBy: { createdAt: 'desc' } });
    res.json({ route: getPreviewRoute(file), poster });
  } catch (error) { next(error); }
});

router.get('/:id/document-preview', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    const preview = await prisma.mediaTransform.findFirst({ where: { fileId: file.id, type: 'document_preview' }, orderBy: { createdAt: 'desc' } });
    res.json({ route: getPreviewRoute(file), preview });
  } catch (error) { next(error); }
});
router.post('/:id/process', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.status(202).json(await processMediaFile(file, { force: req.body.force === true, source: 'api', notify: req.body.notify === true }));
  } catch (error) { next(error); }
});

router.post('/:id/thumbnails', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.status(202).json({ thumbnails: await generateThumbnails(file, { force: req.body.force === true }) });
  } catch (error) { next(error); }
});

router.get('/:id/thumbnails', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.json({ thumbnails: await prisma.mediaThumbnail.findMany({ where: { fileId: file.id }, orderBy: { kind: 'asc' } }) });
  } catch (error) { next(error); }
});

router.get('/:id/metadata', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    const records = await prisma.mediaMetadata.findMany({ where: { fileId: file.id }, orderBy: { key: 'asc' } });
    res.json({ file: { id: file.id, width: file.width, height: file.height, sizeBytes: file.sizeBytes, mimeType: file.mimeType, status: file.status }, metadata: records });
  } catch (error) { next(error); }
});

router.post('/:id/optimize', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.status(202).json({ transform: await optimizeImage(file, { force: req.body.force === true, format: req.body.format || null }) });
  } catch (error) { next(error); }
});

router.post('/:id/transforms', requireAuth, async (req, res, next) => {
  try {
    const file = await ownedMedia(req);
    if (!file) return res.status(404).json({ error: 'not_found' });
    res.status(202).json({ transform: await createMediaTransform(file, req.body || {}) });
  } catch (error) { next(error); }
});

router.get('/processing/jobs/:id', requireAuth, async (req, res, next) => {
  try {
    const job = await getMediaProcessingJob(req.params.id);
    if (!await canAccessMedia(job.file, req.user, { admin: req.user?.role === 'admin' })) return res.status(404).json({ error: 'not_found' });
    res.json({ job });
  } catch (error) { next(error); }
});

router.post('/processing/jobs/:id/retry', requireAuth, async (req, res, next) => {
  try {
    const job = await prisma.mediaProcessingJob.findUnique({ where: { id: req.params.id }, include: { file: true } });
    const failure = job ? null : await prisma.mediaProcessingFailure.findUnique({ where: { id: req.params.id }, include: { file: true } }).catch(() => null);
    const file = job?.file || failure?.file;
    if (!await canAccessMedia(file, req.user, { admin: req.user?.role === 'admin' })) return res.status(404).json({ error: 'not_found' });
    res.status(202).json(await retryMediaProcessingJob(req.params.id));
  } catch (error) { next(error); }
});

router.get('/files', requireAuth, async (req, res, next) => {
  try { res.json({ files: await prisma.mediaFile.findMany({ where: listWhere(req), include: { tags: { include: { tag: true } }, thumbnails: true, transforms: true, metadataRecords: true, processingJobs: { orderBy: { createdAt: 'desc' }, take: 1 }, processingFailures: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit || 100), 200) }) }); } catch (error) { next(error); }
});

router.get('/files/:id', optionalAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id }, include: { tags: { include: { tag: true } }, thumbnails: true, versions: true, usage: true } });
    if (!await canAccessMedia(file, req.user)) return res.status(404).json({ error: 'not_found' });
    await logMediaAccess({ fileId: file.id, userId: req.user?.id || null, action: 'view', req });
    res.json({ file });
  } catch (error) { next(error); }
});

router.post('/upload', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'file_required' });
    res.status(201).json(await createMediaFileFromUpload({ file: req.file, userId: req.user.id, body: req.body, req }));
  } catch (error) { next(error); }
});

router.post('/upload-url', requireAuth, async (req, res) => {
  res.json({ provider: process.env.STORAGE_PROVIDER || 'local', uploadUrl: '/api/media/upload', method: 'POST', expiresIn: 900, fields: { visibility: req.body.visibility || 'private', folderId: req.body.folderId || null } });
});

router.post('/files/:id/download-url', requireAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id } });
    if (!await canAccessMedia(file, req.user)) return res.status(403).json({ error: 'forbidden' });
    await logMediaAccess({ fileId: file.id, userId: req.user.id, action: 'signed_url', req });
    res.json({ url: signMediaUrl(file, { userId: req.user.id, action: 'download', expiresSeconds: req.body.expiresSeconds }), expiresIn: Number(process.env.MEDIA_SIGNED_URL_EXPIRES_SECONDS || 900) });
  } catch (error) { next(error); }
});

router.get('/files/:id/download-url', optionalAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id } });
    const allowed = await canAccessMedia(file, req.user) || verifyMediaSignature(req.params.id, req.user?.id || 'public', req.query.action || 'download', req.query.expires, req.query.signature);
    if (!allowed) return res.status(403).json({ error: 'forbidden' });
    await logMediaAccess({ fileId: file.id, userId: req.user?.id || null, action: 'download', req });
    res.json({ provider: process.env.STORAGE_PROVIDER || 'local', storageKey: file.storageKey, url: file.url || `/storage/media/${file.storageKey}`, expires: req.query.expires || null });
  } catch (error) { next(error); }
});

router.put('/files/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findFirst({ where: { id: req.params.id, ownerId: req.user.id } });
    if (!file) return res.status(404).json({ error: 'not_found' });
    const data = {};
    for (const key of ['folderId','visibility','favorite','metadata','status']) if (req.body[key] !== undefined) data[key] = req.body[key];
    res.json({ file: await prisma.mediaFile.update({ where: { id: file.id }, data }) });
  } catch (error) { next(error); }
});

router.delete('/files/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findFirst({ where: { id: req.params.id, ownerId: req.user.id } });
    if (!file) return res.status(404).json({ error: 'not_found' });
    const permanent = req.query.permanent === 'true';
    if (permanent) {
      await prisma.mediaDeletion.create({ data: { fileId: file.id, userId: req.user.id, permanent: true, reason: req.body?.reason || null } }).catch(() => null);
      await prisma.mediaFile.delete({ where: { id: file.id } });
      return res.json({ deleted: true, permanent: true });
    }
    await prisma.mediaDeletion.create({ data: { fileId: file.id, userId: req.user.id, reason: req.body?.reason || null } }).catch(() => null);
    res.json({ file: await prisma.mediaFile.update({ where: { id: file.id }, data: { deletedAt: new Date(), status: 'trash' } }) });
  } catch (error) { next(error); }
});

router.post('/folders', requireAuth, async (req, res, next) => { try { res.status(201).json({ folder: await prisma.mediaFolder.create({ data: { ownerId: req.user.id, parentId: req.body.parentId || null, name: req.body.name, visibility: req.body.visibility || 'private', metadata: req.body.metadata || {} } }) }); } catch (error) { next(error); } });
router.get('/folders', requireAuth, async (req, res, next) => { try { res.json({ folders: await prisma.mediaFolder.findMany({ where: { ownerId: req.user.id, deletedAt: null }, orderBy: { createdAt: 'desc' } }) }); } catch (error) { next(error); } });
router.put('/folders/:id', requireAuth, async (req, res, next) => { try { res.json({ folder: await prisma.mediaFolder.updateMany({ where: { id: req.params.id, ownerId: req.user.id }, data: { name: req.body.name, parentId: req.body.parentId, visibility: req.body.visibility, metadata: req.body.metadata } }) }); } catch (error) { next(error); } });
router.delete('/folders/:id', requireAuth, async (req, res, next) => { try { res.json({ folder: await prisma.mediaFolder.updateMany({ where: { id: req.params.id, ownerId: req.user.id }, data: { deletedAt: new Date() } }) }); } catch (error) { next(error); } });

router.post('/files/:id/tags', requireAuth, async (req, res, next) => {
  try {
    const file = await prisma.mediaFile.findFirst({ where: { id: req.params.id, ownerId: req.user.id } });
    if (!file) return res.status(404).json({ error: 'not_found' });
    const name = String(req.body.name || '').trim();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const tag = await prisma.mediaTag.upsert({ where: { slug }, update: { name }, create: { name, slug } });
    res.status(201).json({ tag, link: await prisma.mediaFileTag.upsert({ where: { fileId_tagId: { fileId: file.id, tagId: tag.id } }, update: {}, create: { fileId: file.id, tagId: tag.id } }) });
  } catch (error) { next(error); }
});
router.delete('/files/:id/tags/:tagId', requireAuth, async (req, res, next) => { try { await prisma.mediaFileTag.deleteMany({ where: { fileId: req.params.id, tagId: req.params.tagId, file: { ownerId: req.user.id } } }); res.json({ deleted: true }); } catch (error) { next(error); } });
router.get('/usage', requireAuth, async (req, res, next) => { try { res.json({ usage: await getMediaUsage(req.user.id) }); } catch (error) { next(error); } });
router.get('/providers', requireAuth, requireAdmin, async (req, res) => res.json({ supported: supportedStorageProviders, configured: process.env.STORAGE_PROVIDER || 'local' }));

export default router;

