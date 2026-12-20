import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { createAsset, createFolder, deleteAsset, favoriteTarget, listAssets, updateAsset } from '../services/asset-manager.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listAssets({ user: req.user, query: req.query, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json({ asset: await createAsset({ user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.put('/:id', async (req, res, next) => { try { res.json({ asset: await updateAsset({ id: req.params.id, user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.delete('/:id', async (req, res, next) => { try { res.json({ asset: await deleteAsset({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.post('/folders', async (req, res, next) => { try { res.status(201).json({ folder: await createFolder({ user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); } });
router.post('/favorites', async (req, res, next) => { try { res.status(201).json({ favorite: await favoriteTarget({ user: req.user, targetType: req.body.targetType || 'asset', targetId: req.body.targetId }) }); } catch (error) { next(error); } });
export default router;