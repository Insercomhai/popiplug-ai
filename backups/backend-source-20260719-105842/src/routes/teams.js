import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { addTeamMember, createTeam, listTeams } from '../services/team.service.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getTeamUsage } from '../services/organization-usage.service.js';

const router = Router();
router.use(requireAuth);
router.get('/', async (req, res, next) => { try { res.json(await listTeams({ user: req.user, query: req.query })); } catch (error) { next(error); } });
router.get('/:id/usage', workspaceContext({ required: 'analytics.read', optional: false }), async (req, res, next) => { try { res.json(await getTeamUsage({ teamId: req.params.id, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json({ team: await createTeam({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.post('/members', async (req, res, next) => { try { res.status(201).json({ member: await addTeamMember({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
export default router;
