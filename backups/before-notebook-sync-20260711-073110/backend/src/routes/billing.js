import { Router } from 'express';
import { publicUser, requireAdmin, requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { auditOrganizationAction } from '../services/organization-enforcement.service.js';
import { enforceGovernance } from '../services/governance-enforcer.service.js';
import { prisma } from '../db/prisma.js';
import { TOOL_CREDIT_COSTS, addCredits, getCreditAccount, refundReservedCredits } from '../services/credits.service.js';
import { cancelStripeSubscription, createStripeCheckout, getBillingHistory, listCreditPackages, listPlans, processStripeWebhook } from '../services/billing.service.js';

const router = Router();

router.get('/plans', async (req, res, next) => {
  try {
    const data = await listPlans();
    res.json({ data, packages: listCreditPackages() });
  } catch (error) {
    next(error);
  }
});

router.get('/account', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try {
    const credits = await getCreditAccount(req.user.id);
    const plans = await listPlans();
    const organization = req.workspace?.organizationId ? await prisma.organization.findUnique({ where: { id: req.workspace.organizationId }, select: { id: true, name: true, credits: true, billing: true } }) : null;
    res.json({ user: publicUser(req.user), credits, organizationCredits: organization, workspace: req.workspace, plans, packages: listCreditPackages() });
  } catch (error) {
    next(error);
  }
});

router.get('/credits', requireAuth, workspaceContext({ optional: false }), async (req, res, next) => {
  try {
    const organization = req.workspace?.organizationId ? await prisma.organization.findUnique({ where: { id: req.workspace.organizationId }, select: { id: true, name: true, credits: true } }) : null;
    res.json({ credits: await getCreditAccount(req.user.id), organizationCredits: organization, workspace: req.workspace });
  } catch (error) {
    next(error);
  }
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

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    res.json(await getBillingHistory(req.user.id));
  } catch (error) {
    next(error);
  }
});

router.post('/checkout', requireAuth, workspaceContext({ required: 'billing.read', optional: false }), async (req, res, next) => {
  try {
    const mode = req.body.mode === 'subscription' ? 'subscription' : 'payment';
    await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: mode === 'subscription' ? 'billing.subscription.change' : 'billing.credits.purchase', permission: 'billing.read', targetType: 'billing_checkout', payload: req.body, credits: Number(req.body.credits || 0), skipQuota: true });
    const checkout = await createStripeCheckout({
      user: req.user,
      mode,
      planCode: req.body.planCode,
      packageCode: req.body.packageCode
    });
    res.status(201).json(checkout);
  } catch (error) {
    next(error);
  }
});

router.post('/confirm', requireAuth, async (req, res, next) => {
  try {
    const payment = await prisma.payment.findFirst({
      where: { userId: req.user.id, providerPaymentId: req.body.providerPaymentId }
    });
    if (!payment) return res.status(404).json({ error: 'not_found', message: 'Pagamento nao encontrado.' });
    res.json({ payment });
  } catch (error) {
    next(error);
  }
});

router.post('/subscription/cancel', requireAuth, workspaceContext({ required: 'billing.write', optional: false }), async (req, res, next) => {
  try {
    await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'billing.subscription.cancel', permission: 'billing.write', targetType: 'subscription', targetId: req.body.subscriptionId, payload: req.body, skipQuota: true });
    const subscription = await cancelStripeSubscription({ userId: req.user.id, subscriptionId: req.body.subscriptionId });
    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

router.post('/subscription/change', requireAuth, workspaceContext({ required: 'billing.write', optional: false }), async (req, res, next) => {
  try {
    await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'billing.subscription.change', permission: 'billing.write', targetType: 'subscription', payload: req.body, skipQuota: true });
    const checkout = await createStripeCheckout({ user: req.user, mode: 'subscription', planCode: req.body.planCode });
    res.status(201).json(checkout);
  } catch (error) {
    next(error);
  }
});

router.post('/webhooks/stripe', async (req, res, next) => {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.rawBody || JSON.stringify(req.body || {});
    const result = await processStripeWebhook(rawBody, req.headers['stripe-signature']);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/webhooks/paypal', async (req, res) => {
  res.status(501).json({
    error: 'paypal_webhook_not_enabled',
    message: 'PayPal preparado para arquitetura, mas exige validacao pelo PAYPAL_WEBHOOK_ID antes de processar eventos.'
  });
});

router.post('/credits/topup', requireAuth, workspaceContext({ required: 'billing.write', optional: false }), async (req, res, next) => {
  try {
    if (req.user.plan !== 'enterprise') {
      return res.status(403).json({ error: 'forbidden', message: 'Top-up manual permitido apenas para contas enterprise nesta etapa.' });
    }

    await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'billing.credits.topup', permission: 'billing.write', targetType: 'credits', payload: req.body, credits: Number(req.body.amount || 0), skipQuota: true });
    const result = await addCredits({
      userId: req.user.id,
      amount: req.body.amount,
      reason: 'enterprise_topup',
      metadata: { source: 'billing_api', workspace: req.workspace || null }
    });

    await auditOrganizationAction({ workspace: req.workspace, user: req.user, action: 'billing.credits.topup', targetType: 'credits', metadata: { amount: req.body.amount } }).catch(() => null);
    res.json({ user: publicUser(result.user), ledger: result.ledger });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/payments', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { user: true } });
    res.json({ payments });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/coupons', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ coupons });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/coupons', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: String(req.body.code || '').trim().toUpperCase(),
        type: req.body.type || 'credits',
        value: Number(req.body.value || 0),
        credits: Number(req.body.credits || 0),
        maxRedemptions: req.body.maxRedemptions ? Number(req.body.maxRedemptions) : null,
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
        metadata: req.body.metadata || {}
      }
    });
    res.status(201).json({ coupon });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/refund', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await enforceGovernance({ user: req.user, workspace: req.workspace, req, action: 'billing.credits.topup', permission: 'billing.write', targetType: 'credits', payload: req.body, credits: Number(req.body.amount || 0), skipQuota: true });
    const result = await addCredits({
      userId: req.body.userId,
      amount: req.body.credits,
      reason: 'admin_manual_refund',
      metadata: { adminUserId: req.user.id, paymentId: req.body.paymentId || null, note: req.body.note || null }
    });
    await refundReservedCredits({
      userId: req.body.userId,
      amount: req.body.releaseReserved || 1,
      reason: 'admin_release_reserved',
      metadata: { adminUserId: req.user.id }
    }).catch(() => null);
    res.json({ refund: result });
  } catch (error) {
    next(error);
  }
});

export default router;




