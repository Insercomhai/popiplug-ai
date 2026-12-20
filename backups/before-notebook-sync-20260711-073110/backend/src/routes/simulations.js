import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { listPolicySimulations, runPolicySimulation } from '../services/simulation.service.js';

const router = Router();
router.use(requireAuth, workspaceContext({ required: 'governance.read', optional: false }));
router.get('/', async (req, res, next) => { try { res.json(await listPolicySimulations({ workspace: req.workspace, query: req.query })); } catch (error) { next(error); } });
router.post('/', workspaceContext({ required: 'governance.write', optional: false }), async (req, res, next) => { try { res.status(201).json({ simulation: await runPolicySimulation({ user: req.user, workspace: req.workspace, body: req.body, req }) }); } catch (error) { next(error); } });
export default router;
