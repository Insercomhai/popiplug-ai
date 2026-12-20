import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { workspaceWhere } from '../services/organization-enforcement.service.js';
import { createMarketplaceItem, downloadMarketplaceItem, ensureMarketplaceCategories, favoriteMarketplaceItem, getMarketplaceItem, listMarketplaceItems, moderateMarketplaceItem, purchaseMarketplaceItem, reportMarketplaceItem, reviewMarketplaceItem, updateMarketplaceItem } from '../services/marketplace.service.js';

const router = Router();

router.get('/items', optionalAuth, async (req, res, next) => {
  try { res.json({ items: await listMarketplaceItems(req.query) }); } catch (error) { next(error); }
});

router.get('/items/:id', optionalAuth, async (req, res, next) => {
  try { res.json({ item: await getMarketplaceItem(req.params.id, req.user?.id || null) }); } catch (error) { next(error); }
});

router.post('/items', requireAuth, workspaceContext({ required: 'marketplace.publish', optional: false }), async (req, res, next) => {
  try { res.status(201).json({ item: await createMarketplaceItem({ userId: req.user.id, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.put('/items/:id', requireAuth, workspaceContext({ required: 'marketplace.write', optional: false }), async (req, res, next) => {
  try { res.json({ item: await updateMarketplaceItem({ userId: req.user.id, itemId: req.params.id, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.delete('/items/:id', requireAuth, workspaceContext({ required: 'marketplace.write', optional: false }), async (req, res, next) => {
  try { res.json({ item: await updateMarketplaceItem({ userId: req.user.id, itemId: req.params.id, body: { metadata: { deletedByOwner: true } }, workspace: req.workspace }).then(() => prisma.marketplaceItem.update({ where: { id: req.params.id }, data: { status: 'removed' } })) }); } catch (error) { next(error); }
});

router.post('/items/:id/purchase', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try { res.status(201).json(await purchaseMarketplaceItem({ userId: req.user.id, itemId: req.params.id, workspace: req.workspace })); } catch (error) { next(error); }
});

router.post('/items/:id/download', requireAuth, async (req, res, next) => {
  try { res.json(await downloadMarketplaceItem({ userId: req.user.id, itemId: req.params.id, req })); } catch (error) { next(error); }
});

router.post('/items/:id/favorite', requireAuth, async (req, res, next) => {
  try { res.json(await favoriteMarketplaceItem(req.user.id, req.params.id)); } catch (error) { next(error); }
});

router.post('/items/:id/review', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try { res.status(201).json(await reviewMarketplaceItem({ userId: req.user.id, itemId: req.params.id, body: req.body, workspace: req.workspace })); } catch (error) { next(error); }
});

router.post('/items/:id/report', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try { res.status(201).json(await reportMarketplaceItem({ userId: req.user.id, itemId: req.params.id, body: req.body, workspace: req.workspace })); } catch (error) { next(error); }
});

router.get('/categories', async (req, res, next) => {
  try { await ensureMarketplaceCategories(); res.json({ categories: await prisma.marketplaceCategory.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }) }); } catch (error) { next(error); }
});

router.get('/creator/:id', async (req, res, next) => {
  try {
    const creator = await prisma.creatorProfile.findFirst({ where: { OR: [{ id: req.params.id }, { userId: req.params.id }] }, include: { user: true } });
    if (!creator) return res.status(404).json({ error: 'not_found', message: 'Criador nao encontrado.' });
    const items = await prisma.marketplaceItem.findMany({ where: { ownerId: creator.userId, status: 'approved' }, orderBy: { createdAt: 'desc' }, take: 50 });
    res.json({ creator, items });
  } catch (error) { next(error); }
});

router.get('/my-items', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try { res.json({ items: await prisma.marketplaceItem.findMany({ where: workspaceWhere(req.workspace), include: { category: true, purchases: true, downloads: true }, orderBy: { createdAt: 'desc' } }) }); } catch (error) { next(error); }
});

router.get('/my-purchases', requireAuth, async (req, res, next) => {
  try { res.json({ purchases: await prisma.marketplacePurchase.findMany({ where: { buyerId: req.user.id }, include: { item: { include: { category: true, owner: true } } }, orderBy: { createdAt: 'desc' } }) }); } catch (error) { next(error); }
});

router.get('/admin/items', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ items: await prisma.marketplaceItem.findMany({ include: { owner: true, category: true, purchases: true, reports: true }, orderBy: { createdAt: 'desc' }, take: 200 }) }); } catch (error) { next(error); }
});

router.post('/admin/items/:id/moderate', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ item: await moderateMarketplaceItem({ itemId: req.params.id, action: req.body.action, reason: req.body.reason, featured: req.body.featured ?? null }) }); } catch (error) { next(error); }
});

router.get('/admin/reviews', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ reviews: await prisma.marketplaceReview.findMany({ include: { item: true, user: true }, orderBy: { createdAt: 'desc' }, take: 200 }) }); } catch (error) { next(error); }
});

router.get('/admin/reports', requireAuth, requireAdmin, async (req, res, next) => {
  try { res.json({ reports: await prisma.marketplaceReport.findMany({ include: { item: true, user: true }, orderBy: { createdAt: 'desc' }, take: 200 }) }); } catch (error) { next(error); }
});

export default router;


