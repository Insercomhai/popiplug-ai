import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { addProjectMember, createProject, deleteProject, getProject, listProjects, updateProject } from '../services/project.service.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getProjectUsage } from '../services/organization-usage.service.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';

const router = Router();
router.get('/', requireAuth, async (req, res, next) => { try { res.json(await listProjects({ user: req.user, query: req.query })); } catch (error) { next(error); } });
router.post('/', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.project.create', permission: 'projects.*', targetType: 'project', payload: req.body, skipQuota: true }); res.status(201).json({ project: await createProject({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.get('/:id', optionalAuth, async (req, res, next) => { try { res.json({ project: await getProject({ id: req.params.id, user: req.user || {}, required: 'read' }) }); } catch (error) { next(error); } });
router.get('/:id/usage', workspaceContext({ required: 'analytics.read', optional: false }), async (req, res, next) => { try { res.json(await getProjectUsage({ projectId: req.params.id, workspace: req.workspace })); } catch (error) { next(error); } });
router.patch('/:id', requireAuth, async (req, res, next) => { try { res.json({ project: await updateProject({ id: req.params.id, user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.put('/:id', requireAuth, async (req, res, next) => { try { res.json({ project: await updateProject({ id: req.params.id, user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.delete('/:id', requireAuth, async (req, res, next) => { try { res.json(await deleteProject({ id: req.params.id, user: req.user })); } catch (error) { next(error); } });
router.post('/:id/members', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => { try { await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'enterprise.project.member.add', permission: 'projects.*', targetType: 'project', targetId: req.params.id, payload: req.body, skipQuota: true }); res.status(201).json({ member: await addProjectMember({ user: req.user, body: { ...req.body, projectId: req.params.id } }) }); } catch (error) { next(error); } });
export default router;

