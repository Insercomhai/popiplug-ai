import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { addCredits } from './credits.service.js';

const STRIPE_API_URL = 'https://api.stripe.com/v1';
const DEFAULT_CURRENCY = String(process.env.BILLING_CURRENCY || 'USD').toUpperCase();

export const BILLING_PLANS = [
  { code: 'free', name: 'Free', description: 'Plano gratuito para testar a plataforma.', priceCents: 0, credits: Number(process.env.FREE_TRIAL_CREDITS || 20), interval: 'month', trialDays: 0, providerPriceId: null },
  { code: 'basic', name: 'Basic', description: 'Criadores iniciantes.', priceCents: 900, credits: 1200, interval: 'month', trialDays: 7, providerPriceId: process.env.STRIPE_PRICE_BASIC || null },
  { code: 'pro', name: 'Pro', description: 'Produção recorrente de imagem, voz e vídeo.', priceCents: 2900, credits: 6000, interval: 'month', trialDays: 7, providerPriceId: process.env.STRIPE_PRICE_PRO || null },
  { code: 'premium', name: 'Premium', description: 'Estúdios e times com alto volume.', priceCents: 7900, credits: 22000, interval: 'month', trialDays: 7, providerPriceId: process.env.STRIPE_PRICE_PREMIUM || null }
];

export const CREDIT_PACKAGES = [
  { code: 'credits_500', name: '500 creditos', credits: 500, amountCents: 500 },
  { code: 'credits_1500', name: '1.500 creditos', credits: 1500, amountCents: 1200 },
  { code: 'credits_5000', name: '5.000 creditos', credits: 5000, amountCents: 3500 }
];

function hasStripeKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key && key.startsWith('sk_') && !key.includes('replace'));
}

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.APP_ORIGIN || 'https://ai.popiplug.com';
}

function encodeStripeParams(params, prefix = null, output = new URLSearchParams()) {
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) {
      value.forEach((item, index) => encodeStripeParams(item, `${name}[${index}]`, output));
      return;
    }
    if (typeof value === 'object') {
      encodeStripeParams(value, name, output);
      return;
    }
    output.append(name, String(value));
  });
  return output;
}

export async function ensureDefaultPlans() {
  await Promise.all(BILLING_PLANS.map((plan) => prisma.plan.upsert({
    where: { code: plan.code },
    update: {
      name: plan.name,
      description: plan.description,
      priceCents: plan.priceCents,
      currency: DEFAULT_CURRENCY,
      credits: plan.credits,
      interval: plan.interval,
      trialDays: plan.trialDays,
      providerPriceId: plan.providerPriceId,
      active: true
    },
    create: {
      code: plan.code,
      name: plan.name,
      description: plan.description,
      priceCents: plan.priceCents,
      currency: DEFAULT_CURRENCY,
      credits: plan.credits,
      interval: plan.interval,
      trialDays: plan.trialDays,
      provider: 'stripe',
      providerPriceId: plan.providerPriceId,
      active: true
    }
  })));
}

export async function listPlans() {
  await ensureDefaultPlans();
  return prisma.plan.findMany({ where: { active: true }, orderBy: { priceCents: 'asc' } });
}

export function listCreditPackages() {
  return CREDIT_PACKAGES.map((item) => ({ ...item, currency: DEFAULT_CURRENCY }));
}

export async function createStripeCheckout({ user, mode, planCode, packageCode }) {
  if (!hasStripeKey()) {
    throw Object.assign(new Error('STRIPE_SECRET_KEY nao configurada para modo teste.'), { statusCode: 503, code: 'stripe_not_configured' });
  }

  const appUrl = getAppUrl();
  let checkout;
  let metadata;

  if (mode === 'subscription') {
    const plan = (await listPlans()).find((item) => item.code === planCode);
    if (!plan || plan.code === 'free') throw Object.assign(new Error('Plano pago invalido.'), { statusCode: 400 });
    if (!plan.providerPriceId) throw Object.assign(new Error(`Stripe price nao configurado para o plano ${plan.code}.`), { statusCode: 503 });
    metadata = { userId: user.id, planCode: plan.code, credits: plan.credits, checkoutType: 'subscription' };
    checkout = {
      mode: 'subscription',
      customer_email: user.email,
      line_items: [{ price: plan.providerPriceId, quantity: 1 }],
      success_url: `${appUrl}/billing?checkout=success`,
      cancel_url: `${appUrl}/billing?checkout=cancelled`,
      metadata,
      subscription_data: { metadata }
    };
  } else {
    const pack = CREDIT_PACKAGES.find((item) => item.code === packageCode);
    if (!pack) throw Object.assign(new Error('Pacote de creditos invalido.'), { statusCode: 400 });
    metadata = { userId: user.id, packageCode: pack.code, credits: pack.credits, checkoutType: 'credits' };
    checkout = {
      mode: 'payment',
      customer_email: user.email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: DEFAULT_CURRENCY.toLowerCase(),
          unit_amount: pack.amountCents,
          product_data: { name: pack.name }
        }
      }],
      success_url: `${appUrl}/billing?checkout=success`,
      cancel_url: `${appUrl}/billing?checkout=cancelled`,
      metadata,
      payment_intent_data: { metadata }
    };
  }

  const response = await fetch(`${STRIPE_API_URL}/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: encodeStripeParams(checkout)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(body.error?.message || 'Falha ao iniciar checkout Stripe.'), {
      statusCode: response.status,
      code: 'stripe_checkout_failed',
      providerMessage: body.error?.message
    });
  }

  const amount = mode === 'subscription'
    ? (await listPlans()).find((item) => item.code === planCode)?.priceCents || 0
    : CREDIT_PACKAGES.find((item) => item.code === packageCode)?.amountCents || 0;

  await prisma.payment.create({
    data: {
      userId: user.id,
      provider: 'stripe',
      providerPaymentId: body.id,
      status: 'checkout_created',
      amount,
      currency: DEFAULT_CURRENCY,
      credits: Number(metadata.credits || 0),
      type: mode,
      metadata: { checkoutSession: body.id, ...metadata }
    }
  });

  return { provider: 'stripe', checkoutSessionId: body.id, url: body.url, mode };
}

export function verifyStripeSignature(rawBody, signatureHeader) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw Object.assign(new Error('STRIPE_WEBHOOK_SECRET nao configurado.'), { statusCode: 503 });
  if (!signatureHeader) throw Object.assign(new Error('Assinatura Stripe ausente.'), { statusCode: 400 });

  const parts = Object.fromEntries(signatureHeader.split(',').map((part) => part.split('=')));
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) throw Object.assign(new Error('Assinatura Stripe invalida.'), { statusCode: 400 });

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  if (expected.length !== signature.length) {
    throw Object.assign(new Error('Assinatura Stripe rejeitada.'), { statusCode: 400 });
  }
  const valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  if (!valid) throw Object.assign(new Error('Assinatura Stripe rejeitada.'), { statusCode: 400 });
}

async function recordBillingEvent(tx, { userId = null, provider, eventType, providerEventId, status, metadata }) {
  return tx.billingEvent.create({ data: { userId, provider, eventType, providerEventId, status, metadata } });
}

export async function processStripeWebhook(rawBody, signatureHeader) {
  verifyStripeSignature(rawBody, signatureHeader);
  const event = JSON.parse(rawBody);

  const existing = await prisma.webhookEvent.findUnique({ where: { providerEventId: event.id } });
  if (existing?.status === 'processed') {
    return { duplicate: true, eventId: event.id, status: existing.status };
  }

  await prisma.webhookEvent.upsert({
    where: { providerEventId: event.id },
    update: { status: 'processing', payload: event },
    create: { provider: 'stripe', providerEventId: event.id, eventType: event.type, status: 'processing', payload: event }
  });

  const object = event.data?.object || {};
  const metadata = object.metadata || {};
  const userId = metadata.userId || null;
  const credits = Number(metadata.credits || 0);

  await prisma.$transaction(async (tx) => {
    if (event.type === 'checkout.session.completed') {
      await tx.payment.upsert({
        where: { providerPaymentId: object.id },
        update: { status: 'paid', metadata: object, credits },
        create: {
          userId,
          provider: 'stripe',
          providerPaymentId: object.id,
          status: 'paid',
          amount: Number(object.amount_total || 0),
          currency: String(object.currency || DEFAULT_CURRENCY).toUpperCase(),
          credits,
          type: metadata.checkoutType || object.mode || 'checkout',
          metadata: object
        }
      });
    }

    if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
      await tx.invoice.upsert({
        where: { providerInvoiceId: object.id },
        update: { status: object.status || event.type, metadata: object },
        create: {
          userId,
          provider: 'stripe',
          providerInvoiceId: object.id,
          status: object.status || event.type,
          amount: Number(object.amount_paid || object.amount_due || 0),
          currency: String(object.currency || DEFAULT_CURRENCY).toUpperCase(),
          credits,
          metadata: object
        }
      });
    }

    if (event.type.startsWith('customer.subscription.')) {
      await tx.subscription.upsert({
        where: { providerSubscriptionId: object.id },
        update: {
          status: object.status || 'updated',
          cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
          currentPeriodStart: object.current_period_start ? new Date(object.current_period_start * 1000) : undefined,
          currentPeriodEnd: object.current_period_end ? new Date(object.current_period_end * 1000) : undefined,
          metadata: object
        },
        create: {
          userId,
          provider: 'stripe',
          providerSubscriptionId: object.id,
          status: object.status || 'created',
          cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
          currentPeriodStart: object.current_period_start ? new Date(object.current_period_start * 1000) : null,
          currentPeriodEnd: object.current_period_end ? new Date(object.current_period_end * 1000) : null,
          metadata: object
        }
      });
    }

    await recordBillingEvent(tx, { userId, provider: 'stripe', eventType: event.type, providerEventId: event.id, status: 'processed', metadata: object });
    await tx.webhookEvent.update({ where: { providerEventId: event.id }, data: { status: 'processed', processedAt: new Date() } });
  });

  if (event.type === 'checkout.session.completed' && userId && credits > 0) {
    await addCredits({ userId, amount: credits, reason: 'stripe_checkout_paid', provider: 'stripe', metadata: { eventId: event.id, sessionId: object.id } });
  }

  if (event.type === 'invoice.paid' && userId && credits > 0) {
    await addCredits({ userId, amount: credits, reason: 'stripe_invoice_paid', provider: 'stripe', metadata: { eventId: event.id, invoiceId: object.id } });
  }

  return { eventId: event.id, type: event.type, status: 'processed' };
}

export async function getBillingHistory(userId) {
  const [payments, invoices, creditTransactions, subscriptions] = await Promise.all([
    prisma.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.invoice.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.creditLedger.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.subscription.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10, include: { plan: true } })
  ]);
  return { payments, invoices, creditTransactions, subscriptions };
}

export async function cancelStripeSubscription({ userId, subscriptionId }) {
  if (!hasStripeKey()) throw Object.assign(new Error('STRIPE_SECRET_KEY nao configurada.'), { statusCode: 503 });
  const subscription = await prisma.subscription.findFirst({ where: { id: subscriptionId, userId } });
  if (!subscription?.providerSubscriptionId) throw Object.assign(new Error('Assinatura nao encontrada.'), { statusCode: 404 });

  const response = await fetch(`${STRIPE_API_URL}/subscriptions/${subscription.providerSubscriptionId}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ cancel_at_period_end: 'true' })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(body.error?.message || 'Falha ao cancelar assinatura.'), { statusCode: response.status });

  return prisma.subscription.update({
    where: { id: subscription.id },
    data: { cancelAtPeriodEnd: true, status: body.status || subscription.status, metadata: body }
  });
}