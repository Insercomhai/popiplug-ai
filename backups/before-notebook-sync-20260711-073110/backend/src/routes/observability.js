import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getObservabilityDashboard, getProviderHealth, getWorkerOperationsHealth } from '../services/observability.service.js';
import { getLiveEventTimeline } from '../services/event-stream.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ required: 'governance.read', optional: false }));
router.get('/', async (req, res, next) => { try { res.json({ observability: await getObservabilityDashboard({ workspace: req.workspace }) }); } catch (error) { next(error); } });
router.get('/events', async (req, res, next) => { try { res.json(await getLiveEventTimeline({ workspace: req.workspace, limit: req.query.limit || 100 })); } catch (error) { next(error); } });
router.get('/providers', async (req, res, next) => { try { res.json(await getProviderHealth({ workspace: req.workspace })); } catch (error) { next(error); } });
router.get('/workers', async (req, res, next) => { try { res.json(await getWorkerOperationsHealth({ workspace: req.workspace })); } catch (error) { next(error); } });
export default router;
