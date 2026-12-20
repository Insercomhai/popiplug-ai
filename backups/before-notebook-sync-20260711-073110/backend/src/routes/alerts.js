import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { createAlertRule, evaluateAlertRules, listAlerts, triggerAlert } from '../services/alert-engine.service.js';
import { acknowledgeAlert, evaluateOperationalAlerts, resolveAlert } from '../services/alert-evaluator.service.js';
import { handleSseStream } from '../services/live-event-stream.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ required: 'governance.read', optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listAlerts({ workspace: req.workspace, query: req.query })); } catch (error) { next(error); } });
router.get('/stream', async (req, res, next) => { try { await handleSseStream({ req, res, workspace: req.workspace, user: req.user, streamType: 'alerts' }); } catch (error) { next(error); } });
router.post('/', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.status(201).json({ rule: await createAlertRule({ user: req.user, workspace: req.workspace, body: req.body, req }) }); } catch (error) { next(error); } });
router.post('/trigger', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.status(201).json({ alert: await triggerAlert({ user: req.user, workspace: req.workspace, req, ...req.body }) }); } catch (error) { next(error); } });
router.post('/evaluate', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.json(await evaluateOperationalAlerts({ user: req.user, workspace: req.workspace, req })); } catch (error) { next(error); } });
router.post('/:id/acknowledge', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.json(await acknowledgeAlert({ id: req.params.id, user: req.user, workspace: req.workspace, body: req.body, req })); } catch (error) { next(error); } });
router.post('/:id/resolve', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.json(await resolveAlert({ id: req.params.id, user: req.user, workspace: req.workspace, body: req.body, req })); } catch (error) { next(error); } });
export default router;
