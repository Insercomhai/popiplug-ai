import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { createStyle, deleteStyle, listStyles, updateStyle } from '../services/style.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listStyles({ user: req.user, query: req.query, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json({ style: await createStyle({ user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.put('/:id', async (req, res, next) => { try { res.json({ style: await updateStyle({ id: req.params.id, user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.delete('/:id', async (req, res, next) => { try { res.json({ style: await deleteStyle({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); } });
export default router;