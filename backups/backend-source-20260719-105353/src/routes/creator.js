import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getCreatorDashboard } from '../services/creator.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ optional: false }));
router.get('/dashboard', async (req, res, next) => { try { res.json(await getCreatorDashboard({ user: req.user, workspace: req.workspace })); } catch (error) { next(error); } });
export default router;