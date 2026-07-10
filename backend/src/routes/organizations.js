import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createInvitation, createOrganization, createOrganizationApiKey, deleteOrganization, listOrganizations, updateOrganization } from '../services/organization.service.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { getOrganizationUsage } from '../services/organization-usage.service.js';

const router = Router();
router.use(requireAuth);
router.get('/', async (req, res, next) => { try { res.json(await listOrganizations({ user: req.user })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json({ organization: await createOrganization({ user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.put('/:id', async (req, res, next) => { try { res.json({ organization: await updateOrganization({ id: req.params.id, user: req.user, body: req.body }) }); } catch (error) { next(error); } });
router.delete('/:id', async (req, res, next) => { try { res.json({ organization: await deleteOrganization({ id: req.params.id, user: req.user }) }); } catch (error) { next(error); } });
router.get('/:id/usage', workspaceContext({ required: 'analytics.read', optional: false }), async (req, res, next) => { try { res.json(await getOrganizationUsage({ organizationId: req.params.id, user: req.user, workspace: req.workspace })); } catch (error) { next(error); } });
router.post('/:id/api-keys', async (req, res, next) => { try { res.status(201).json(await createOrganizationApiKey({ user: req.user, body: { ...req.body, organizationId: req.params.id } })); } catch (error) { next(error); } });
router.post('/:id/invitations', async (req, res, next) => { try { res.status(201).json(await createInvitation({ user: req.user, body: { ...req.body, organizationId: req.params.id } })); } catch (error) { next(error); } });
export default router;