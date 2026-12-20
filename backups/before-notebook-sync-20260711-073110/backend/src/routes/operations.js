import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getOperationsOverview, getOperationsDashboard, getOperationsEvents, getOperationsHealth, runOperationsAutomation } from '../services/operations.service.js';
import { getWorkerRunHistory } from '../services/operations-worker.service.js';
import { handleSseStream, streamHealthPoller } from '../services/live-event-stream.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ required: 'governance.read', optional: false }));
router.get('/', async (req, res, next) => { try { res.json({ operations: await getOperationsOverview({ user: req.user, workspace: req.workspace, req }) }); } catch (error) { next(error); } });
router.get('/dashboard', async (req, res, next) => { try { res.json({ dashboard: await getOperationsDashboard({ user: req.user, workspace: req.workspace, req }) }); } catch (error) { next(error); } });
router.get('/events', async (req, res, next) => { try { res.json(await getOperationsEvents({ workspace: req.workspace, query: req.query })); } catch (error) { next(error); } });
router.get('/events/stream', async (req, res, next) => { try { await handleSseStream({ req, res, workspace: req.workspace, user: req.user, streamType: 'enterprise_events' }); } catch (error) { next(error); } });
router.get('/health', async (req, res, next) => { try { res.json({ health: await getOperationsHealth({ workspace: req.workspace }) }); } catch (error) { next(error); } });
router.get('/health/stream', async (req, res, next) => { try { await handleSseStream({ req, res, workspace: req.workspace, user: req.user, streamType: 'operations_health', poller: streamHealthPoller({ workspace: req.workspace }) }); } catch (error) { next(error); } });
router.get('/workers', async (req, res, next) => { try { res.json(await getWorkerRunHistory({ workspace: req.workspace, query: req.query })); } catch (error) { next(error); } });
router.post('/automation/run', workspaceContext({ required: 'governance.approve', optional: false }), async (req, res, next) => { try { res.json(await runOperationsAutomation({ user: req.user, workspace: req.workspace, req })); } catch (error) { next(error); } });
export default router;
