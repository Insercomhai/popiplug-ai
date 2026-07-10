import express from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { requireAdminPermission } from '../services/admin.service.js';
import {
  cleanupAnalyticsEvents,
  createHealthSnapshot,
  generateDailySummary,
  getAiUsageMetrics,
  getAnalyticsOverview,
  getCommunityMetrics,
  getCreditMetrics,
  getErrorMetrics,
  getHealthMetrics,
  getMarketplaceMetrics,
  getPerformanceMetrics,
  getRevenueMetrics,
  getUserMetrics,
  trackAnalyticsEvent
} from '../services/analytics.service.js';

const router = express.Router();

function days(req, fallback = 30) {
  return Math.min(Math.max(Number(req.query.days || fallback), 1), 365);
}

const protectAnalytics = [requireAuth, requireAdminPermission('analytics.read'), workspaceContext({ optional: true })];

router.get('/overview', protectAnalytics, async (req, res, next) => {
  try { res.json({ analytics: await getAnalyticsOverview(days(req)) }); } catch (error) { next(error); }
});

router.get('/users', protectAnalytics, async (req, res, next) => {
  try { res.json({ users: await getUserMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/revenue', protectAnalytics, async (req, res, next) => {
  try { res.json({ revenue: await getRevenueMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/credits', protectAnalytics, async (req, res, next) => {
  try { res.json({ credits: await getCreditMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/ai-usage', protectAnalytics, async (req, res, next) => {
  try { res.json({ aiUsage: await getAiUsageMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/marketplace', protectAnalytics, async (req, res, next) => {
  try { res.json({ marketplace: await getMarketplaceMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/community', protectAnalytics, async (req, res, next) => {
  try { res.json({ community: await getCommunityMetrics(days(req)) }); } catch (error) { next(error); }
});

router.get('/performance', protectAnalytics, async (req, res, next) => {
  try { res.json({ performance: await getPerformanceMetrics(days(req, 7)) }); } catch (error) { next(error); }
});

router.get('/errors', protectAnalytics, async (req, res, next) => {
  try { res.json({ errors: await getErrorMetrics(days(req, 7)) }); } catch (error) { next(error); }
});

router.get('/health', protectAnalytics, async (req, res, next) => {
  try { res.json({ health: await getHealthMetrics() }); } catch (error) { next(error); }
});

router.post('/events', optionalAuth, workspaceContext({ optional: true }), async (req, res, next) => {
  try {
    const result = await trackAnalyticsEvent({ req, eventType: req.body.eventType, category: req.body.category, metadata: { ...(req.body.metadata || {}), workspace: req.workspace || null }, sessionId: req.body.sessionId || null });
    res.status(202).json({ accepted: true, skipped: Boolean(result.skipped) });
  } catch (error) { next(error); }
});

router.post('/summary/daily', protectAnalytics, async (req, res, next) => {
  try { res.json({ summary: await generateDailySummary(req.body.date ? new Date(req.body.date) : new Date()) }); } catch (error) { next(error); }
});

router.post('/health/snapshot', protectAnalytics, async (req, res, next) => {
  try { res.json({ snapshot: await createHealthSnapshot({ publicSnapshot: Boolean(req.body.public) }) }); } catch (error) { next(error); }
});

router.post('/cleanup', protectAnalytics, async (req, res, next) => {
  try { res.json({ cleanup: await cleanupAnalyticsEvents() }); } catch (error) { next(error); }
});

export default router;


