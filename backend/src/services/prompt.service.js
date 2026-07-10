import { prisma } from '../db/prisma.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { safeJson } from './workflow-engine.service.js';
import { applyWorkspaceMetadata, assertSameWorkspace, auditOrganizationAction, workspaceWhere } from './organization-enforcement.service.js';

const MODALITIES = new Set(['image', 'video', 'music', 'voice', 'avatar', 'chat', 'workflow']);
const VISIBILITIES = new Set(['private', 'shared', 'public', 'marketplace', 'community']);
const UNSAFE_PROMPT = [/__proto__/i, /<script/i, /javascript:/i, /system\s*:\s*ignore/i];
function statusError(message, statusCode = 400, code = 'prompt_error') { return Object.assign(new Error(message), { statusCode, code }); }
function cleanText(value = '', max = 8000) { return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max); }
function defaultWorkspace(user) { return { type: 'personal', userId: user.id, id: user.id }; }
export function validatePromptText(value = '') { const text = cleanText(value); if (!text) throw statusError('Prompt content is required.', 400, 'prompt_required'); if (UNSAFE_PROMPT.some((pattern) => pattern.test(text))) throw statusError('Prompt contains unsafe content.', 400, 'unsafe_prompt'); return text; }
function normalizeModality(value = 'image') { const item = String(value || 'image').toLowerCase(); if (!MODALITIES.has(item)) throw statusError('Invalid prompt modality.', 400, 'invalid_prompt_modality'); return item; }
function normalizeVisibility(value = 'private') { const item = String(value || 'private').toLowerCase(); if (!VISIBILITIES.has(item)) throw statusError('Invalid prompt visibility.', 400, 'invalid_prompt_visibility'); return item; }

async function writePromptHistory({ user, prompt = null, action, body = {} }) {
  await prisma.promptHistory?.create({ data: { ownerId: user.id, promptId: prompt?.id || null, action, content: body.content || prompt?.content || '', negativePrompt: body.negativePrompt ?? prompt?.negativePrompt ?? null, category: body.category || prompt?.category || null, modality: body.modality || prompt?.modality || null, variables: safeJson(body.variables || prompt?.variables || []), metadata: safeJson(body.metadata || {}) } }).catch(() => null);
  await trackAnalyticsEvent({ eventType: `system.prompt.${action}`, category: 'creator', userId: user.id, metadata: { promptId: prompt?.id || null } }).catch(() => null);
}

export async function listPrompts({ user, query = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const where = { deletedAt: null, OR: [workspaceWhere(active), { visibility: { in: ['public', 'community', 'marketplace'] } }] };
  if (query.modality) where.modality = String(query.modality);
  if (query.category) where.category = String(query.category);
  if (query.favorite === 'true') where.favorite = true;
  if (query.q) where.AND = [{ OR: [{ title: { contains: String(query.q), mode: 'insensitive' } }, { content: { contains: String(query.q), mode: 'insensitive' } }] }];
  const [prompts, collections, history] = await Promise.all([
    prisma.promptTemplate.findMany({ where, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }),
    prisma.promptCollection.findMany({ where: { ownerId: user.id }, orderBy: { updatedAt: 'desc' }, take: 100 }).catch(() => []),
    prisma.promptHistory.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 }).catch(() => [])
  ]);
  return { prompts, collections, history, workspace: active, categories: ['marketing', 'cinematic', 'character', 'voice', 'music', 'avatar', 'workflow'] };
}

export async function createPrompt({ user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const data = applyWorkspaceMetadata({ ownerId: user.id, collectionId: body.collectionId || null, title: cleanText(body.title || 'Untitled prompt', 160), content: validatePromptText(body.content || body.prompt), negativePrompt: body.negativePrompt ? cleanText(body.negativePrompt, 4000) : null, category: cleanText(body.category || 'general', 80), modality: normalizeModality(body.modality), variables: safeJson(body.variables || []), tags: safeJson(body.tags || []), status: body.status || 'draft', visibility: normalizeVisibility(body.visibility), favorite: body.favorite === true, metadata: safeJson(body.metadata || {}) }, active);
  const prompt = await prisma.promptTemplate.create({ data });
  await writePromptHistory({ user, prompt, action: 'created' });
  await auditOrganizationAction({ workspace: active, user, action: 'prompt.created', targetType: 'prompt', targetId: prompt.id });
  return prompt;
}

export async function updatePrompt({ id, user, body = {}, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const existing = await prisma.promptTemplate.findFirst({ where: { id, deletedAt: null } });
  if (!existing || !assertSameWorkspace(existing, active)) throw statusError('Prompt not found.', 404, 'prompt_not_found');
  const data = {};
  if (body.title !== undefined) data.title = cleanText(body.title, 160);
  if (body.content !== undefined || body.prompt !== undefined) data.content = validatePromptText(body.content || body.prompt);
  if (body.negativePrompt !== undefined) data.negativePrompt = body.negativePrompt ? cleanText(body.negativePrompt, 4000) : null;
  if (body.category !== undefined) data.category = cleanText(body.category, 80);
  if (body.modality !== undefined) data.modality = normalizeModality(body.modality);
  if (body.variables !== undefined) data.variables = safeJson(body.variables || []);
  if (body.tags !== undefined) data.tags = safeJson(body.tags || []);
  if (body.visibility !== undefined) data.visibility = normalizeVisibility(body.visibility);
  if (body.favorite !== undefined) data.favorite = body.favorite === true;
  if (body.metadata !== undefined) data.metadata = { ...(existing.metadata || {}), ...safeJson(body.metadata || {}) };
  data.version = { increment: 1 };
  const prompt = await prisma.promptTemplate.update({ where: { id: existing.id }, data });
  await prisma.promptTemplate.create({ data: { ownerId: user.id, collectionId: existing.collectionId, title: existing.title, content: existing.content, negativePrompt: existing.negativePrompt, category: existing.category, modality: existing.modality, variables: existing.variables, tags: existing.tags, status: 'version', visibility: 'private', favorite: false, version: existing.version, parentId: existing.id, metadata: { ...(existing.metadata || {}), versionOf: existing.id } } }).catch(() => null);
  await writePromptHistory({ user, prompt, action: 'updated', body });
  await auditOrganizationAction({ workspace: active, user, action: 'prompt.updated', targetType: 'prompt', targetId: prompt.id });
  return prompt;
}

export async function deletePrompt({ id, user, workspace = null }) {
  const active = workspace || defaultWorkspace(user);
  const prompt = await prisma.promptTemplate.findFirst({ where: { id, deletedAt: null } });
  if (!prompt || !assertSameWorkspace(prompt, active)) throw statusError('Prompt not found.', 404, 'prompt_not_found');
  const deleted = await prisma.promptTemplate.update({ where: { id: prompt.id }, data: { deletedAt: new Date(), status: 'deleted' } });
  await writePromptHistory({ user, prompt: deleted, action: 'deleted' });
  await auditOrganizationAction({ workspace: active, user, action: 'prompt.deleted', targetType: 'prompt', targetId: deleted.id });
  return deleted;
}

export function buildNegativePrompt(parts = []) { return [...new Set((parts || []).map((item) => cleanText(item, 120)).filter(Boolean))].join(', '); }
export function optimizePrompt({ content, style = '', modality = 'image', negativePrompt = '' }) { const prompt = validatePromptText(content); return { prompt: [prompt, style && `style: ${cleanText(style, 240)}`, `optimized for ${normalizeModality(modality)} generation`, 'high detail, coherent composition'].filter(Boolean).join(', '), negativePrompt: negativePrompt || buildNegativePrompt(['low quality', 'blurry', 'artifacts', 'distorted anatomy', 'unreadable text']) }; }
export function translatePrompt({ content, targetLanguage = 'en' }) { return { targetLanguage, prompt: validatePromptText(content), note: 'Translation is prepared for AI Router backed translation in production.' }; }