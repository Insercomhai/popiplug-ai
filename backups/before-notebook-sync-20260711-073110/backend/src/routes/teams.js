import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { addTeamMember, createTeam, listTeams } from '../services/team.service.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getTeamUsage } from '../services/organization-usage.service.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';

const router = Router();
router.use(requireAuth);
router.get('/', async (req, res, next) => { try { res.json(await listTeams({ user: req.user, query: req.query })); } catch (error) { next(error); } });
router.get('/:id/usage', workspaceContext({ required: 'analytics.read', optional: false }), async (req, res, next) => { try { res.json(await getTeamUsage({ teamId: req.params.id, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/', workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.team.create', permission: 'teams.*', targetType: 'team', payload: req.body, skipQuota: true }); res.status(201).json({ team: await createTeam({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.post('/members', workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.team.member.add', permission: 'members.invite', targetType: 'team_member', payload: req.body, skipQuota: true }); res.status(201).json({ member: await addTeamMember({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
export default router;


