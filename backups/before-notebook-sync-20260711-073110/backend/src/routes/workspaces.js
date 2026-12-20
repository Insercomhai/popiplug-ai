import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getCurrentWorkspace, listWorkspaces, switchWorkspace } from '../services/workspace.service.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';

const router = Router();
router.use(requireAuth);
router.get('/', async (req, res, next) => { try { res.json(await listWorkspaces({ user: req.user })); } catch (error) { next(error); } });
router.get('/current', workspaceContext({ optional: false }), async (req, res) => { res.json({ workspace: req.workspace }); });
router.post('/current', workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.workspace.switch', targetType: 'workspace', payload: req.body, skipApproval: true, skipQuota: true, skipBilling: true }); res.json(await switchWorkspace({ user: req.user, body: req.body })); } catch (error) { next(error); } });
router.post('/switch', workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.workspace.switch', targetType: 'workspace', payload: req.body, skipApproval: true, skipQuota: true, skipBilling: true }); res.json(await switchWorkspace({ user: req.user, body: req.body })); } catch (error) { next(error); } });
export default router;

