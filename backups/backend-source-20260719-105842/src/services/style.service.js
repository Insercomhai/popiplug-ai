import { prisma } from '../db/prisma.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { safeJson } from './workflow-engine.service.js';
import { applyWorkspaceMetadata, assertSameWorkspace, auditOrganizationAction, workspaceWhere } from './organization-enforcement.service.js';

const STYLE_TYPES = ['character', 'anime', 'realistic', 'cartoon', 'pixar', 'cinematic', 'lighting', 'camera', 'lens', 'pose', 'face', 'background', 'color', 'custom'];
const BUILTIN_STYLES = [
  { title: 'Pixar Character', type: 'pixar', prompt: 'expressive 3D animated feature style, warm shapes, cinematic family-film lighting' },
  { title: 'Cinematic Realism', type: 'cinematic', prompt: 'cinematic realism, natural skin texture, controlled contrast, professional color grade' },
  { title: 'Anime Hero', type: 'anime', prompt: 'high-end anime key art, clean linework, dynamic pose, luminous eyes' },
  { title: 'Studio Softbox', type: 'lighting', prompt: 'large softbox lighting, gentle falloff, clean product shadows' },
  { title: '35mm Documentary', type: 'lens', prompt: '35mm documentary lens, natural perspective, shallow depth of field' }
];
function statusError(message, statusCode = 400, code = 'style_error') { return Object.assign(new Error(message), { statusCode, code }); }
function clean(value = '', max = 1000) { return String(value || '').trim().slice(0, max); }
function normalizeType(value = 'custom') { const type = clean(value, 40).toLowerCase(); if (!STYLE_TYPES.includes(type)) throw statusError('Invalid style type.', 400, 'invalid_style_type'); return type; }
function defaultWorkspace(user) { return { type: 'personal', userId: user.id, id: user.id }; }

export async function ensureBuiltinStyleCategories() {
  for (const type of STYLE_TYPES) await prisma.styleCategory?.upsert({ where: { slug: type }, update: { title: type.replace(/-/g, ' ') }, create: { slug: type, title: type.replace(/-/g, ' '), sortOrder: STYLE_TYPES.indexOf(type) } }).catch(() => null);
  return true;
}

export async function listStyles({ user, query = {}, workspace = null }) {
  await ensureBuiltinStyleCategories();
  const active = workspace || defaultWorkspace(user);
  const where = { deletedAt: null, OR: [{ ownerId: null }, workspaceWhere(active), { visibility: { in: ['public', 'community', 'marketplace'] } }] };
  if (query.type) where.type = String(query.type);
  if (query.q) where.title = { contains: String(query.q), mode: 'insensitive' };
  const [styles, categories] = await Promise.all([
    prisma.stylePreset.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []),
    prisma.styleCategory.findMany({ orderBy: { sortOrder: 'asc' } }).catch(() => [])
  ]);
  const builtin = BUILTIN_STYLES.map((style, index) => ({ id: `builtin_${index}`, ownerId: null, visibility: 'public', favorite: false, settings: {}, tags: [style.type], createdAt: null, updatedAt: null, ...style }));
  return { styles: [...builtin, ...styles], categories, types: STYLE_TYPES, workspace: active };
}

export async function createStyle({ user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const style = await prisma.stylePreset.create({ data: applyWorkspaceMetadata({ ownerId: user.id, categoryId: body.categoryId || null, title: clean(body.title || 'Untitled style', 160), description: body.description ? clean(body.description, 1000) : null, type: normalizeType(body.type), prompt: body.prompt ? clean(body.prompt, 4000) : null, settings: safeJson(body.settings || {}), tags: safeJson(body.tags || []), visibility: body.visibility || 'private', favorite: body.favorite === true }, active) });
  await auditOrganizationAction({ workspace: active, user, action: 'style.created', targetType: 'style', targetId: style.id, metadata: { type: style.type } });
  await trackAnalyticsEvent({ eventType: 'system.creator.style.created', category: 'creator', userId: user.id, metadata: { styleId: style.id, type: style.type, workspace: active.type } }).catch(() => null);
  return style;
}

export async function updateStyle({ id, user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const existing = await prisma.stylePreset.findFirst({ where: { id, deletedAt: null } });
  if (!existing || !assertSameWorkspace(existing, active)) throw statusError('Style not found.', 404, 'style_not_found');
  const data = {};
  if (body.title !== undefined) data.title = clean(body.title, 160);
  if (body.description !== undefined) data.description = body.description ? clean(body.description, 1000) : null;
  if (body.type !== undefined) data.type = normalizeType(body.type);
  if (body.prompt !== undefined) data.prompt = body.prompt ? clean(body.prompt, 4000) : null;
  if (body.settings !== undefined) data.settings = safeJson(body.settings || {});
  if (body.tags !== undefined) data.tags = safeJson(body.tags || []);
  if (body.visibility !== undefined) data.visibility = body.visibility;
  if (body.favorite !== undefined) data.favorite = body.favorite === true;
  const style = await prisma.stylePreset.update({ where: { id: existing.id }, data });
  await auditOrganizationAction({ workspace: active, user, action: 'style.updated', targetType: 'style', targetId: style.id });
  return style;
}

export async function deleteStyle({ id, user, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const existing = await prisma.stylePreset.findFirst({ where: { id, deletedAt: null } });
  if (!existing || !assertSameWorkspace(existing, active)) throw statusError('Style not found.', 404, 'style_not_found');
  const style = await prisma.stylePreset.update({ where: { id: existing.id }, data: { deletedAt: new Date() } });
  await auditOrganizationAction({ workspace: active, user, action: 'style.deleted', targetType: 'style', targetId: style.id });
  return style;
}