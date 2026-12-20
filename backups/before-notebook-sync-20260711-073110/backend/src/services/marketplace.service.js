import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { applyWorkspaceMetadata, assertSameWorkspace, auditOrganizationAction, workspaceWhere } from './organization-enforcement.service.js';
import { enforceGovernance } from './governance-enforcer.service.js';

export const MARKETPLACE_CATEGORIES = [
  ['image-prompts', 'Image Prompts'],
  ['video-prompts', 'Video Prompts'],
  ['lora', 'LoRA'],
  ['checkpoints', 'Checkpoints'],
  ['styles', 'Styles'],
  ['ai-templates', 'AI Templates'],
  ['avatar-presets', 'Avatar Presets'],
  ['voice-presets', 'Voice Presets'],
  ['music-presets', 'Music Presets'],
  ['workflows', 'Workflows'],
  ['developer-assets', 'Developer Assets']
];

const ALLOWED_MIME_TYPES = new Set([
  'application/json', 'text/plain', 'text/markdown', 'application/pdf', 'application/zip',
  'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'audio/mpeg', 'audio/wav'
]);

export function slugify(value) {
  return String(value || 'item').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
}

export function marketplaceConfig() {
  return {
    uploadMaxBytes: Number(process.env.MARKETPLACE_UPLOAD_MAX_MB || 250) * 1024 * 1024,
    commissionPercent: Number(process.env.MARKETPLACE_COMMISSION_PERCENT || 20),
    userUploadsEnabled: String(process.env.MARKETPLACE_ENABLE_USER_UPLOADS || 'true') === 'true',
    requireApproval: String(process.env.MARKETPLACE_REQUIRE_APPROVAL || 'true') === 'true',
    storageProvider: process.env.MARKETPLACE_STORAGE_PROVIDER || 'local-private'
  };
}

export async function ensureMarketplaceCategories() {
  await Promise.all(MARKETPLACE_CATEGORIES.map(([slug, name], index) => prisma.marketplaceCategory.upsert({
    where: { slug },
    update: { name, active: true, sortOrder: index },
    create: { slug, name, active: true, sortOrder: index }
  })));
}

export function validateAssetFiles(files = []) {
  const config = marketplaceConfig();
  return files.map((file) => {
    const mimeType = String(file.mimeType || file.type || '').toLowerCase();
    const sizeBytes = Number(file.sizeBytes || file.size || 0);
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw Object.assign(new Error(`Tipo de arquivo nao permitido: ${mimeType}`), { statusCode: 400, code: 'invalid_mime_type' });
    }
    if (sizeBytes <= 0 || sizeBytes > config.uploadMaxBytes) {
      throw Object.assign(new Error('Arquivo excede o limite permitido.'), { statusCode: 400, code: 'invalid_file_size' });
    }
    return { ...file, mimeType, sizeBytes };
  });
}

function publicWhere(query = {}) {
  const where = { status: 'approved' };
  if (query.category) where.category = { slug: String(query.category) };
  if (query.type) where.type = String(query.type);
  if (query.q) {
    const q = String(query.q);
    where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { summary: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }];
  }
  return where;
}

export async function listMarketplaceItems(query = {}) {
  await ensureMarketplaceCategories();
  const sort = String(query.sort || 'trending');
  const orderBy = sort === 'newest' ? { createdAt: 'desc' } : sort === 'price' ? { priceCredits: 'asc' } : { trendingScore: 'desc' };
  return prisma.marketplaceItem.findMany({ where: publicWhere(query), include: { category: true, owner: true, reviews: true, purchases: true, downloads: true }, orderBy, take: Math.min(Number(query.limit || 48), 100) });
}

export async function getMarketplaceItem(idOrSlug, userId = null) {
  const item = await prisma.marketplaceItem.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: { category: true, owner: true, files: true, versions: { orderBy: { createdAt: 'desc' } }, reviews: { include: { user: true }, orderBy: { createdAt: 'desc' } }, purchases: true, favorites: true }
  });
  if (!item) throw Object.assign(new Error('Item nao encontrado.'), { statusCode: 404 });
  if (item.status !== 'approved' && item.ownerId !== userId) throw Object.assign(new Error('Item indisponivel.'), { statusCode: 404 });
  return item;
}

export async function createMarketplaceItem({ userId, body, workspace = null }) {
  await enforceGovernance({ user: { id: userId }, workspace, action: 'marketplace.publish', permission: 'marketplace.publish', targetType: 'marketplace_item', payload: body, quotaAmount: 1, credits: Number(body.priceCredits || 0) });
  const config = marketplaceConfig();
  if (!config.userUploadsEnabled) throw Object.assign(new Error('Uploads de usuarios estao desativados.'), { statusCode: 403 });
  await ensureMarketplaceCategories();
  const category = body.categorySlug ? await prisma.marketplaceCategory.findUnique({ where: { slug: body.categorySlug } }) : null;
  const title = String(body.title || '').trim();
  if (title.length < 3) throw Object.assign(new Error('Titulo obrigatorio.'), { statusCode: 400 });
  const baseSlug = slugify(body.slug || title);
  const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
  const files = validateAssetFiles(body.files || []);
  const status = config.requireApproval ? 'pending_review' : 'approved';
  const priceCredits = Math.max(0, Number(body.priceCredits || 0));

  return prisma.$transaction(async (tx) => {
    await tx.creatorProfile.upsert({ where: { userId }, update: {}, create: { userId, displayName: body.creatorName || 'PopiPlug Creator' } });
    const item = await tx.marketplaceItem.create({
      data: {
        ownerId: userId,
        categoryId: category?.id || null,
        slug,
        title,
        summary: body.summary || null,
        description: body.description || null,
        type: body.type || category?.name || 'asset',
        status,
        priceCredits,
        commissionPercent: config.commissionPercent,
        previewUrls: body.previewUrls || [],
        tags: body.tags || [],
        metadata: applyWorkspaceMetadata({ metadata: body.metadata || {} }, workspace || body.workspace || { type: 'personal', userId, id: userId }).metadata,
        approvedAt: status === 'approved' ? new Date() : null,
        publishedAt: status === 'approved' ? new Date() : null
      }
    });
    const version = await tx.assetVersion.create({ data: { itemId: item.id, version: body.version || '1.0.0', notes: body.versionNotes || null } });
    for (const file of files) {
      await tx.assetFile.create({ data: { itemId: item.id, versionId: version.id, ownerId: userId, fileName: file.fileName || file.name, storageKey: file.storageKey || `marketplace/${item.id}/${file.fileName || file.name}`, mimeType: file.mimeType, sizeBytes: file.sizeBytes, visibility: 'private', checksum: file.checksum || null, metadata: file.metadata || {} } });
    }
    await tx.securityLog.create({ data: { userId, action: 'marketplace.item.created', metadata: { itemId: item.id, status, workspace: workspace || null } } }).catch(() => null);
    const full = await tx.marketplaceItem.findUnique({ where: { id: item.id }, include: { category: true, files: true, versions: true } });
    await auditOrganizationAction({ workspace, user: { id: userId }, action: 'marketplace.item.created', targetType: 'marketplace_item', targetId: item.id, metadata: { status } }).catch(() => null);
    return full;
  });
}

export async function updateMarketplaceItem({ userId, itemId, body, isAdmin = false, workspace = null }) {
  await enforceGovernance({ user: { id: userId }, workspace, action: 'marketplace.update', permission: 'marketplace.publish', targetType: 'marketplace_item', targetId: itemId, payload: body, skipQuota: true });
  const existing = await prisma.marketplaceItem.findUnique({ where: { id: itemId } });
  if (!existing) throw Object.assign(new Error('Item nao encontrado.'), { statusCode: 404 });
  if (!isAdmin && existing.ownerId !== userId && (!workspace || !assertSameWorkspace(existing, workspace))) throw Object.assign(new Error('Sem permissao.'), { statusCode: 403 });
  if (workspace && !assertSameWorkspace(existing, workspace)) throw Object.assign(new Error('Item fora do workspace ativo.'), { statusCode: 404, code: 'workspace_scope_mismatch' });
  return prisma.marketplaceItem.update({ where: { id: itemId }, data: { title: body.title ?? existing.title, summary: body.summary ?? existing.summary, description: body.description ?? existing.description, priceCredits: body.priceCredits === undefined ? existing.priceCredits : Math.max(0, Number(body.priceCredits)), previewUrls: body.previewUrls ?? existing.previewUrls, tags: body.tags ?? existing.tags, metadata: body.metadata === undefined ? existing.metadata : applyWorkspaceMetadata({ metadata: body.metadata || {} }, workspace || { type: 'personal', userId, id: userId }).metadata } });
}

export async function purchaseMarketplaceItem({ userId, itemId, workspace = null }) {
  await enforceGovernance({ user: { id: userId }, workspace, action: 'marketplace.purchase', permission: 'marketplace.read', targetType: 'marketplace_item', targetId: itemId, skipQuota: true, skipApproval: true });
  return prisma.$transaction(async (tx) => {
    const existing = await tx.marketplacePurchase.findUnique({ where: { itemId_buyerId: { itemId, buyerId: userId } } });
    if (existing) return { purchase: existing, duplicate: true };
    const item = await tx.marketplaceItem.findUnique({ where: { id: itemId } });
    if (!item || item.status !== 'approved') throw Object.assign(new Error('Item indisponivel para compra.'), { statusCode: 400 });
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw Object.assign(new Error('Usuario nao encontrado.'), { statusCode: 401 });
    const cost = Math.max(0, Number(item.priceCredits || 0));
    if (cost > 0 && user.plan !== 'enterprise') {
      const wallet = await tx.userCredits.upsert({ where: { userId }, update: {}, create: { userId, balance: Math.max(0, user.credits || 0), lifetimeEarned: Math.max(0, user.credits || 0) } });
      const available = wallet.balance - wallet.reserved;
      if (available < cost) throw Object.assign(new Error('Creditos insuficientes.'), { statusCode: 402, code: 'insufficient_credits', details: { required: cost, available } });
      const updatedWallet = await tx.userCredits.update({ where: { userId }, data: { balance: { decrement: cost }, lifetimeSpent: { increment: cost } } });
      await tx.user.update({ where: { id: userId }, data: { credits: updatedWallet.balance } });
      await tx.creditLedger.create({ data: { userId, amount: -cost, balance: updatedWallet.balance, reason: 'marketplace_purchase', metadata: { itemId } } });
    }
    const purchase = await tx.marketplacePurchase.create({ data: { itemId, buyerId: userId, priceCredits: cost, status: 'completed' } });
    await tx.securityLog.create({ data: { userId, action: 'marketplace.item.purchased', metadata: { itemId, cost } } }).catch(() => null);
    return { purchase, duplicate: false };
  });
}

export async function downloadMarketplaceItem({ userId, itemId, req }) {
  const item = await prisma.marketplaceItem.findUnique({ where: { id: itemId }, include: { files: true } });
  if (!item || item.status !== 'approved') throw Object.assign(new Error('Item indisponivel.'), { statusCode: 404 });
  const hasPurchase = item.priceCredits === 0 || item.ownerId === userId || await prisma.marketplacePurchase.findUnique({ where: { itemId_buyerId: { itemId, buyerId: userId } } });
  if (!hasPurchase) throw Object.assign(new Error('Compra necessaria para download.'), { statusCode: 402 });
  const file = item.files[0] || null;
  const download = await prisma.marketplaceDownload.create({ data: { itemId, userId, fileId: file?.id || null, ipAddress: req.ip, userAgent: req.headers['user-agent'] || null } });
  return { download, url: file ? `/api/marketplace/items/${itemId}/download?file=${file.id}&token=signed-placeholder` : null, storageProvider: marketplaceConfig().storageProvider };
}

export async function favoriteMarketplaceItem(userId, itemId) {
  const favorite = await prisma.marketplaceFavorite.upsert({ where: { itemId_userId: { itemId, userId } }, update: {}, create: { itemId, userId } });
  return { favorite };
}

export async function reviewMarketplaceItem({ userId, itemId, body, workspace = null }) {
  await enforceGovernance({ user: { id: userId }, workspace, action: 'marketplace.review', permission: 'marketplace.review', targetType: 'marketplace_item', targetId: itemId, payload: body, skipQuota: true });
  const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
  const review = await prisma.marketplaceReview.upsert({ where: { itemId_userId: { itemId, userId } }, update: { rating, title: body.title || null, body: body.body || null }, create: { itemId, userId, rating, title: body.title || null, body: body.body || null } });
  return { review };
}

export async function reportMarketplaceItem({ userId, itemId, body, workspace = null }) {
  await enforceGovernance({ user: { id: userId }, workspace, action: 'marketplace.report', permission: 'marketplace.read', targetType: 'marketplace_item', targetId: itemId, payload: body, skipQuota: true, skipApproval: true });
  const reason = String(body.reason || '').trim();
  if (!reason) throw Object.assign(new Error('Motivo do report obrigatorio.'), { statusCode: 400 });
  const report = await prisma.marketplaceReport.create({ data: { itemId, userId, reason, details: body.details || null } });
  return { report };
}

export async function moderateMarketplaceItem({ itemId, action, reason = null, featured = null }) {
  const data = {};
  if (action === 'approve') Object.assign(data, { status: 'approved', approvedAt: new Date(), publishedAt: new Date(), rejectionReason: null });
  if (action === 'reject') Object.assign(data, { status: 'rejected', rejectionReason: reason || 'Rejected by admin' });
  if (action === 'remove') Object.assign(data, { status: 'removed' });
  if (featured !== null) data.featured = Boolean(featured);
  return prisma.marketplaceItem.update({ where: { id: itemId }, data });
}




