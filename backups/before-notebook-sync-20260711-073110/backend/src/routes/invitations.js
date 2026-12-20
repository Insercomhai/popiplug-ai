import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';
import { createInvitation } from '../services/organization.service.js';
import { acceptInvitation } from '../services/invitation-acceptance.service.js';

const router = Router();
router.use(requireAuth);
router.post('/accept', async (req, res, next) => { try { res.json(await acceptInvitation({ user: req.user, token: req.body.token })); } catch (error) { next(error); } });
router.post('/', workspaceContext({ required: 'members.invite', optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.invitation.create', permission: 'members.invite', targetType: 'organization_invitation', payload: req.body, skipQuota: true }); res.status(201).json(await createInvitation({ user: req.user, body: req.body })); } catch (error) { next(error); } });
export default router;
