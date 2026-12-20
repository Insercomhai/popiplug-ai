import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { createPrompt, deletePrompt, listPrompts, optimizePrompt, translatePrompt, updatePrompt } from '../services/prompt.service.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listPrompts({ user: req.user, query: req.query, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json({ prompt: await createPrompt({ user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.put('/:id', async (req, res, next) => { try { res.json({ prompt: await updatePrompt({ id: req.params.id, user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.delete('/:id', async (req, res, next) => { try { res.json({ prompt: await deletePrompt({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.post('/optimize', async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'prompt.optimize', permission: 'prompts.read', targetType: 'prompt', payload: req.body || {}, quotaAmount: 1 }); res.json(optimizePrompt(req.body || {})); } catch (error) { next(error); } });
router.post('/translate', async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'prompt.translate', permission: 'prompts.read', targetType: 'prompt', payload: req.body || {}, quotaAmount: 1 }); res.json(translatePrompt(req.body || {})); } catch (error) { next(error); } });
export default router;
