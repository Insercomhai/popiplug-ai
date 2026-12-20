import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  deleteNotification,
  getNotificationPreferences,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  realtimeNotificationsEnabled,
  updateNotificationPreferences
} from '../services/notification.service.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    res.json({ items: await listNotifications(req.user.id, req.query) });
  } catch (error) { next(error); }
});

router.get('/unread-count', async (req, res, next) => {
  try {
    res.json({ unread: await getUnreadCount(req.user.id) });
  } catch (error) { next(error); }
});

router.post('/read-all', async (req, res, next) => {
  try {
    const result = await markAllNotificationsRead(req.user.id);
    res.json({ ok: true, count: result.count });
  } catch (error) { next(error); }
});

router.get('/preferences', async (req, res, next) => {
  try {
    res.json({ preferences: await getNotificationPreferences(req.user.id) });
  } catch (error) { next(error); }
});

router.put('/preferences', async (req, res, next) => {
  try {
    res.json({ preferences: await updateNotificationPreferences(req.user.id, req.body || {}) });
  } catch (error) { next(error); }
});

router.get('/stream', async (req, res, next) => {
  try {
    if (!realtimeNotificationsEnabled()) return res.status(403).json({ error: 'realtime_disabled', message: 'Real-time notifications are disabled.' });
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    let lastCount = await getUnreadCount(req.user.id);
    res.write(`event: unread\ndata: ${JSON.stringify({ unread: lastCount })}\n\n`);
    const interval = setInterval(async () => {
      try {
        const unread = await getUnreadCount(req.user.id);
        if (unread !== lastCount) {
          lastCount = unread;
          res.write(`event: unread\ndata: ${JSON.stringify({ unread })}\n\n`);
        } else {
          res.write(': keepalive\n\n');
        }
      } catch (error) {
        res.write(`event: error\ndata: ${JSON.stringify({ message: 'Notification stream error' })}\n\n`);
      }
    }, Number(process.env.STREAM_INTERVAL_MS || 5000));
    req.on('close', () => clearInterval(interval));
  } catch (error) { next(error); }
});

router.post('/:id/read', async (req, res, next) => {
  try {
    const result = await markNotificationRead(req.user.id, req.params.id);
    res.json({ ok: true, count: result.count });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await deleteNotification(req.user.id, req.params.id);
    res.json({ ok: true, count: result.count });
  } catch (error) { next(error); }
});

export default router;
