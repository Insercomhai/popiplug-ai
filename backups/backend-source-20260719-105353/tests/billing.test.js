import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { getToolCreditCost } from '../src/services/credits.service.js';
import { verifyStripeSignature } from '../src/services/billing.service.js';

test('calculates configurable tool credit cost with quantity', () => {
  assert.equal(getToolCreditCost('text-to-image'), 3);
  assert.equal(getToolCreditCost('text-to-video', { quantity: 2 }), 80);
});

test('validates Stripe webhook signature', () => {
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
  const body = JSON.stringify({ id: 'evt_test', type: 'checkout.session.completed' });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto.createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET).update(`${timestamp}.${body}`).digest('hex');

  assert.doesNotThrow(() => verifyStripeSignature(body, `t=${timestamp},v1=${signature}`));
  assert.throws(() => verifyStripeSignature(body, `t=${timestamp},v1=bad`), /Assinatura Stripe rejeitada/);
});