import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  extractProviderJobId,
  isAsyncProviderResult,
  mapProviderStatus,
  normalizeProviderPayload,
  providerAsyncConfig,
  verifyWebhookSignature
} from '../src/services/provider-async.service.js';
import { validateOutputUrl } from '../src/services/provider-adapter.service.js';

test('maps provider-specific statuses into normalized async states', () => {
  assert.equal(mapProviderStatus('starting'), 'starting');
  assert.equal(mapProviderStatus('in_progress'), 'processing');
  assert.equal(mapProviderStatus('completed'), 'succeeded');
  assert.equal(mapProviderStatus('timed_out'), 'expired');
});

test('detects async provider results that require webhook or polling', () => {
  assert.equal(extractProviderJobId({ id: 'pred_1' }), 'pred_1');
  assert.equal(isAsyncProviderResult({ id: 'pred_1', status: 'starting', urls: { get: 'https://api.example.com/pred_1' } }), true);
  assert.equal(isAsyncProviderResult({ id: 'pred_1', status: 'succeeded', output: ['https://cdn.example.com/a.png'] }), false);
});

test('accepts valid webhook signatures and rejects invalid signatures', () => {
  const payload = { id: 'pred_1', status: 'completed' };
  const timestamp = String(Math.floor(Date.now() / 1000));
  const secret = 'webhook-secret';
  const signature = crypto.createHmac('sha256', secret).update(`${timestamp}.${JSON.stringify(payload)}`).digest('hex');
  assert.equal(verifyWebhookSignature({ provider: 'replicate', payload, signature, timestamp, env: { REPLICATE_WEBHOOK_SECRET: secret } }).ok, true);
  assert.equal(verifyWebhookSignature({ provider: 'replicate', payload, signature: 'bad', timestamp, env: { REPLICATE_WEBHOOK_SECRET: secret } }).ok, false);
});

test('normalizes webhook payloads for success and failure finalization', () => {
  const success = normalizeProviderPayload('replicate', { id: 'pred_1', status: 'succeeded', output: ['https://cdn.example.com/a.png'] });
  assert.equal(success.providerJobId, 'pred_1');
  assert.equal(success.status, 'succeeded');
  const failure = normalizeProviderPayload('runway', { jobId: 'job_1', state: 'failed', error: { message: 'nope' } });
  assert.equal(failure.providerJobId, 'job_1');
  assert.equal(failure.status, 'failed');
});

test('reads async provider webhook and polling configuration', () => {
  const config = providerAsyncConfig({ PROVIDER_WEBHOOKS_ENABLED: 'true', PROVIDER_WEBHOOK_MAX_PAYLOAD_MB: '2', PROVIDER_POLLING_MAX_ATTEMPTS: '7', PROVIDER_JOB_TIMEOUT_SECONDS: '60' });
  assert.equal(config.webhooksEnabled, true);
  assert.equal(config.webhookMaxPayloadBytes, 2 * 1024 * 1024);
  assert.equal(config.pollingMaxAttempts, 7);
  assert.equal(config.jobTimeoutSeconds, 60);
});

test('provider output URL validation blocks unsafe async outputs', () => {
  assert.equal(validateOutputUrl('https://cdn.example.com/result.mp4'), 'https://cdn.example.com/result.mp4');
  assert.throws(() => validateOutputUrl('http://192.168.1.10/result.mp4'), /private host/);
});
