import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createInvitation } from '../services/organization.service.js';
import { acceptInvitation } from '../services/invitation-acceptance.service.js';

const router = Router();
router.use(requireAuth);
router.post('/accept', async (req, res, next) => { try { res.json(await acceptInvitation({ user: req.user, token: req.body.token })); } catch (error) { next(error); } });
router.post('/', async (req, res, next) => { try { res.status(201).json(await createInvitation({ user: req.user, body: req.body })); } catch (error) { next(error); } });
export default router;