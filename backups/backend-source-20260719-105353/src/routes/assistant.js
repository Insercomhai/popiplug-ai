import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { chatWithAssistant, generateWithAssistant } from '../services/assistant.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ optional: false }));
router.post('/chat', async (req, res, next) => { try { res.json(await chatWithAssistant({ user: req.user, body: req.body, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/generate', async (req, res, next) => { try { res.status(202).json(await generateWithAssistant({ user: req.user, body: req.body, workspace: req.workspace })); } catch (error) { next(error); } });
export default router;