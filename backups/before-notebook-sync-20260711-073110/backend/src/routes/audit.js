import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { exportAuditEvents, listAuditEvents } from '../services/audit.service.js';
const router = Router();
router.use(requireAuth, workspaceContext({ required: 'audit.read', optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listAuditEvents({ query: req.query, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/exports', workspaceContext({ required: 'audit.export', optional: false }), async (req, res, next) => { try { res.status(201).json(await exportAuditEvents({ user: req.user, workspace: req.workspace, query: req.body.filters || {}, format: req.body.format || 'json' })); } catch (error) { next(error); } });
export default router;
