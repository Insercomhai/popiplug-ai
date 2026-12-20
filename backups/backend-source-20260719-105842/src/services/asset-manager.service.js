import { prisma } from '../db/prisma.js';
import { canAccessMedia, createMediaFileRecord, signMediaUrl } from './storage.service.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { safeJson } from './workflow-engine.service.js';
import { applyWorkspaceMetadata, assertSameWorkspace, auditOrganizationAction, workspaceWhere } from './organization-enforcement.service.js';

const ASSET_TYPES = new Set(['image', 'video', 'music', 'voice', 'avatar', 'workflow', 'prompt', 'template', 'model']);
const VISIBILITIES = new Set(['private', 'shared', 'public', 'marketplace', 'community']);
function statusError(message, statusCode = 400, code = 'asset_error') { return Object.assign(new Error(message), { statusCode, code }); }
function clean(value = '', max = 500) { return String(value || '').trim().slice(0, max); }
function type(value = 'image') { const item = String(value || 'image').toLowerCase(); if (!ASSET_TYPES.has(item)) throw statusError('Invalid asset type.', 400, 'invalid_asset_type'); return item; }
function visibility(value = 'private') { const item = String(value || 'private').toLowerCase(); if (!VISIBILITIES.has(item)) throw statusError('Invalid asset visibility.', 400, 'invalid_asset_visibility'); return item; }
function defaultWorkspace(user) { return { type: 'personal', userId: user.id, id: user.id }; }

export async function listAssets({ user, query = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const scoped = workspaceWhere(active);
  const where = { deletedAt: null, OR: [scoped, { visibility: { in: ['public', 'community', 'marketplace'] } }] };
  if (query.type) where.type = String(query.type);
  if (query.folderId) where.folderId = String(query.folderId);
  if (query.favorite === 'true') where.id = { in: (await prisma.creatorFavorite.findMany({ where: { ownerId: user.id, targetType: 'asset' }, select: { targetId: true } })).map((item) => item.targetId) };
  if (query.q) where.title = { contains: String(query.q), mode: 'insensitive' };
  const [assets, folders, favorites] = await Promise.all([
    prisma.creatorAsset.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }),
    prisma.creatorFolder.findMany({ where: { deletedAt: null, ...workspaceWhere(active) }, orderBy: { updatedAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.creatorFavorite.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'desc' }, take: 200 }).catch(() => [])
  ]);
  return { assets, folders, favorites, types: [...ASSET_TYPES], workspace: active };
}

export async function createFolder({ user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const data = applyWorkspaceMetadata({ ownerId: user.id, parentId: body.parentId || null, name: clean(body.name || 'New folder', 160), visibility: visibility(body.visibility), permissions: safeJson(body.permissions || {}), metadata: safeJson(body.metadata || {}) }, active);
  const folder = await prisma.creatorFolder.create({ data });
  await auditOrganizationAction({ workspace: active, user, action: 'creator.folder.created', targetType: 'folder', targetId: folder.id });
  return folder;
}

export async function createAsset({ user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const assetType = type(body.type);
  if (body.mediaFileId) {
    const file = await prisma.mediaFile.findUnique({ where: { id: body.mediaFileId } }).catch(() => null);
    if (!await canAccessMedia(file, user)) throw statusError('Media file not found.', 404, 'media_not_found');
  }
  const data = applyWorkspaceMetadata({ ownerId: user.id, folderId: body.folderId || null, mediaFileId: body.mediaFileId || null, workflowId: body.workflowId || null, promptId: body.promptId || null, templateId: body.templateId || null, modelId: body.modelId || null, type: assetType, title: clean(body.title || `${assetType} asset`, 180), description: body.description ? clean(body.description, 1000) : null, visibility: visibility(body.visibility), tags: safeJson(body.tags || []), metadata: safeJson(body.metadata || {}) }, active);
  const asset = await prisma.creatorAsset.create({ data });
  await auditOrganizationAction({ workspace: active, user, action: 'creator.asset.created', targetType: 'asset', targetId: asset.id, metadata: { type: asset.type } });
  await trackAnalyticsEvent({ eventType: 'system.creator.asset.created', category: 'creator', userId: user.id, metadata: { assetId: asset.id, type: asset.type, workspace: active.type } }).catch(() => null);
  return asset;
}

export async function updateAsset({ id, user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const existing = await prisma.creatorAsset.findFirst({ where: { id, deletedAt: null } });
  if (!existing || !assertSameWorkspace(existing, active)) throw statusError('Asset not found.', 404, 'asset_not_found');
  const data = {};
  for (const key of ['folderId', 'mediaFileId', 'workflowId', 'promptId', 'templateId', 'modelId']) if (body[key] !== undefined) data[key] = body[key] || null;
  if (body.type !== undefined) data.type = type(body.type);
  if (body.title !== undefined) data.title = clean(body.title, 180);
  if (body.description !== undefined) data.description = body.description ? clean(body.description, 1000) : null;
  if (body.visibility !== undefined) data.visibility = visibility(body.visibility);
  if (body.tags !== undefined) data.tags = safeJson(body.tags || []);
  if (body.metadata !== undefined) data.metadata = { ...(existing.metadata || {}), ...safeJson(body.metadata || {}) };
  if (Object.keys(data).length) data.version = { increment: 1 };
  const updated = await prisma.creatorAsset.update({ where: { id: existing.id }, data });
  await auditOrganizationAction({ workspace: active, user, action: 'creator.asset.updated', targetType: 'asset', targetId: existing.id });
  return updated;
}

export async function deleteAsset({ id, user, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const existing = await prisma.creatorAsset.findFirst({ where: { id, deletedAt: null } });
  if (!existing || !assertSameWorkspace(existing, active)) throw statusError('Asset not found.', 404, 'asset_not_found');
  const deleted = await prisma.creatorAsset.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: 'trash' } });
  await auditOrganizationAction({ workspace: active, user, action: 'creator.asset.deleted', targetType: 'asset', targetId: existing.id });
  return deleted;
}

export async function favoriteTarget({ user, targetType, targetId }) {
  return prisma.creatorFavorite.upsert({ where: { ownerId_targetType_targetId: { ownerId: user.id, targetType, targetId } }, update: {}, create: { ownerId: user.id, targetType, targetId } });
}

export async function createAssetFromGeneratedOutput({ user, output = {}, body = {}, workspace = null }) {
  const media = output.url ? await createMediaFileRecord({ userId: user.id, originalName: body.title || 'generated-output', storageKey: `creator/${user.id}/${Date.now()}-output`, url: output.url, mimeType: output.mimeType || 'application/octet-stream', kind: 'generated', visibility: body.visibility || 'private', metadata: { source: 'creator_studio', output } }).catch(() => null) : null;
  return createAsset({ user, workspace, body: { ...body, mediaFileId: media?.id || body.mediaFileId || null, metadata: { ...(body.metadata || {}), output, signedUrl: media ? signMediaUrl(media, { userId: user.id }) : null } } });
}