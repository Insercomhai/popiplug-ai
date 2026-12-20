import test from 'node:test';
import assert from 'node:assert/strict';
import { apiError, generateApiKey, hashApiKey, hasScope, maskApiKey, signWebhookPayload } from '../src/services/developer.service.js';

test('generates and hashes API keys without storing raw value', () => {
  const key = generateApiKey();
  const hash = hashApiKey(key);
  assert.match(key, /^pp_/);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, key);
  assert.match(maskApiKey(key), /\.\.\./);
});

test('API scopes support exact and wildcard permissions', () => {
  assert.equal(hasScope(['images:write'], 'images:write'), true);
  assert.equal(hasScope(['images:*'], 'images:write'), true);
  assert.equal(hasScope(['models:read'], 'images:write'), false);
});

test('public API error format is standardized', () => {
  const error = apiError('insufficient_credits', 'Not enough credits.', 402, 'req_test');
  assert.equal(error.payload.error.code, 'insufficient_credits');
  assert.equal(error.payload.error.request_id, 'req_test');
});

test('webhook signature includes timestamp and hmac', async () => {
  const signature = await signWebhookPayload('whsec_test', { id: 'evt_1' }, 123);
  assert.match(signature, /^t=123,v1=[a-f0-9]{64}$/);
});
