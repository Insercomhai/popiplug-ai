import { Router } from 'express';
import { publicUser, requireAuth } from '../middleware/auth.js';
import { prisma } from '../db/prisma.js';
import { TOOL_CREDIT_COSTS, addCredits } from '../services/credits.service.js';

const router = Router();

const plans = [
  { id: 'free', name: 'Free', price: 0, credits: 50 },
  { id: 'pro', name: 'Pro', price: 21, credits: 2000, unlimitedMode: true },
  { id: 'max', name: 'Max', price: 41, credits: 4000, unlimitedMode: true },
  { id: 'business', name: 'Business', price: 174, credits: 12000, unlimitedMode: true },
  { id: 'enterprise', name: 'Enterprise', price: null, credits: null, contactSales: true }
];

router.get('/plans', (req, res) => {
  res.json({ data: plans });
});

router.get('/account', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user), plans });
});

router.get('/credits/costs', (req, res) => {
  res.json({ data: TOOL_CREDIT_COSTS });
});

router.get('/credits/history', requireAuth, async (req, res, next) => {
  try {
    const data = await prisma.creditLedger.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/credits/topup', requireAuth, async (req, res, next) => {
  try {
    if (req.user.plan !== 'enterprise') {
      return res.status(403).json({ error: 'forbidden', message: 'Top-up manual permitido apenas para contas enterprise nesta etapa.' });
    }

    const result = await addCredits({
      userId: req.user.id,
      amount: req.body.amount,
      reason: 'enterprise_topup',
      metadata: { source: 'billing_api' }
    });

    res.json({ user: publicUser(result.user), ledger: result.ledger });
  } catch (error) {
    next(error);
  }
});

export default router;
