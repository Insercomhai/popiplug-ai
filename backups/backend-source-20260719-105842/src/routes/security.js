import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getAuditEvents } from '../middleware/security.js';
import { moderateText } from '../services/ai.service.js';

const router = Router();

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
