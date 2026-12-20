import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getAuditEvents } from '../middleware/security.js';
import { moderateText } from '../services/ai.service.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { createSecurityPolicy, getSecurityCenter, trustDevice } from '../services/security-center.service.js';
import { listRiskEvents, recordRiskEvent } from '../services/risk.service.js';

const router = Router();

router.get('/', requireAuth, workspaceContext({ required: 'security.read', optional: false }), async (req, res, next) => {
  try { res.json({ security: await getSecurityCenter({ workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.post('/policies', requireAuth, workspaceContext({ required: 'security.write', optional: false }), async (req, res, next) => {
  try { res.status(201).json({ policy: await createSecurityPolicy({ user: req.user, workspace: req.workspace, body: req.body, req }) }); } catch (error) { next(error); }
});

router.post('/trusted-devices', requireAuth, workspaceContext({ required: 'security.write', optional: false }), async (req, res, next) => {
  try { res.status(201).json({ device: await trustDevice({ user: req.user, workspace: req.workspace, body: req.body, req }) }); } catch (error) { next(error); }
});

router.get('/risk', requireAuth, workspaceContext({ required: 'security.read', optional: false }), async (req, res, next) => {
  try { res.json(await listRiskEvents({ query: req.query, workspace: req.workspace })); } catch (error) { next(error); }
});

router.post('/risk', requireAuth, workspaceContext({ required: 'security.write', optional: false }), async (req, res, next) => {
  try { res.status(201).json({ event: await recordRiskEvent({ user: req.user, workspace: req.workspace, req, eventType: req.body.eventType || 'manual_review', severity: req.body.severity || 'medium', riskScore: req.body.riskScore || 0, metadata: req.body.metadata || {} }) }); } catch (error) { next(error); }
});

router.get('/audit', requireAuth, (req, res) => {
  res.json({
    status: 'ok',
    data: getAuditEvents(req.query.limit)
  });
});

router.get('/logs', requireAuth, (req, res) => {
  res.json({
    status: 'ok',
    data: getAuditEvents(req.query.limit).map((event) => ({
      timestamp: event.timestamp,
      action: event.action,
      method: event.method,
      path: event.path,
      statusCode: event.metadata?.statusCode || null,
      durationMs: event.metadata?.durationMs || null
    }))
  });
});

router.post('/moderate', requireAuth, async (req, res, next) => {
  try {
    const moderation = await moderateText(req.body);
    res.json({ status: 'ok', moderation });
  } catch (error) {
    next(error);
  }
});

export default router;

