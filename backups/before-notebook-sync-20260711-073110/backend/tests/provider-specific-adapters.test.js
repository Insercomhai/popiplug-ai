import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  ElevenLabsPollingAdapter,
  FalWebhookAdapter,
  KlingWebhookAdapter,
  PixVerseWebhookAdapter,
  ReplicatePollingAdapter,
  ReplicateWebhookAdapter,
  RunwayWebhookAdapter,
  getProviderAsyncAdapter,
  providerSpecificAsyncProviders
} from '../src/services/provider-webhook-adapters.service.js';
import { normalizeProviderPayload, verifyWebhookSignature } from '../src/services/provider-async.service.js';

test('provider-specific adapters are available for all Mission 43 providers', () => {
  for (const provider of ['replicate', 'fal', 'runway', 'kling', 'pixverse', 'elevenlabs']) {
    assert.equal(providerSpecificAsyncProviders.includes(provider), true);
    assert.ok(getProviderAsyncAdapter(provider));
  }
});

test('Replicate webhook and polling schemas parse success outputs', () => {
  const payload = { id: 'pred_1', status: 'succeeded', output: ['https://cdn.example.com/out.webp'], urls: { get: 'https://api.replicate.com/v1/predictions/pred_1' } };
  const parsed = ReplicateWebhookAdapter.parse(payload);
  assert.equal(parsed.providerJobId, 'pred_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(parsed.output, ['https://cdn.example.com/out.webp']);
  assert.equal(ReplicatePollingAdapter.parse(payload).pollUrl, payload.urls.get);
});

test('Fal webhook schema parses completed queue responses', () => {
  const parsed = FalWebhookAdapter.parse({ request_id: 'fal_1', status: 'COMPLETED', images: [{ url: 'https://cdn.example.com/fal.png' }] });
  assert.equal(parsed.providerJobId, 'fal_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(parsed.output, ['https://cdn.example.com/fal.png']);
});

test('Runway webhook schema parses succeeded video artifacts', () => {
  const parsed = RunwayWebhookAdapter.parse({ id: 'run_1', status: 'SUCCEEDED', output: [{ url: 'https://cdn.example.com/runway.mp4' }] });
  assert.equal(parsed.providerJobId, 'run_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(parsed.output, ['https://cdn.example.com/runway.mp4']);
});

test('Kling webhook schema parses task_result videos', () => {
  const parsed = KlingWebhookAdapter.parse({ task_id: 'kling_1', task_status: 'succeed', task_result: { videos: [{ url: 'https://cdn.example.com/kling.mp4' }] } });
  assert.equal(parsed.providerJobId, 'kling_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(parsed.output, ['https://cdn.example.com/kling.mp4']);
});

test('PixVerse webhook schema parses numeric success status', () => {
  const parsed = PixVerseWebhookAdapter.parse({ data: { task_id: 'pix_1', status: 5, video_url: 'https://cdn.example.com/pix.mp4' } });
  assert.equal(parsed.providerJobId, 'pix_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(parsed.output, ['https://cdn.example.com/pix.mp4']);
});

test('ElevenLabs webhook and polling schemas parse audio output', () => {
  const payload = { history_item_id: 'el_1', status: 'done', audio_url: 'https://cdn.example.com/voice.mp3' };
  const parsed = normalizeProviderPayload('elevenlabs', payload);
  assert.equal(parsed.providerJobId, 'el_1');
  assert.equal(parsed.status, 'succeeded');
  assert.deepEqual(ElevenLabsPollingAdapter.parse(payload).output, ['https://cdn.example.com/voice.mp3']);
});

test('provider errors are mapped correctly', () => {
  const parsed = normalizeProviderPayload('runway', { id: 'run_bad', status: 'FAILED', error: { code: 'bad_prompt', message: 'Prompt rejected' } });
  assert.equal(parsed.status, 'failed');
  assert.equal(parsed.error.code, 'bad_prompt');
});

test('invalid provider-specific signatures are rejected', () => {
  const payload = { id: 'pred_1', status: 'succeeded' };
  const timestamp = String(Math.floor(Date.now() / 1000));
  const secret = 'replicate-secret';
  const valid = crypto.createHmac('sha256', secret).update(`${timestamp}.${JSON.stringify(payload)}`).digest('hex');
  assert.equal(verifyWebhookSignature({ provider: 'replicate', payload, signature: valid, timestamp, env: { REPLICATE_WEBHOOK_SECRET: secret } }).ok, true);
  assert.equal(verifyWebhookSignature({ provider: 'replicate', payload, signature: 'bad', timestamp, env: { REPLICATE_WEBHOOK_SECRET: secret } }).ok, false);
});

test('provider-specific polling can be disabled per provider', () => {
  const previous = process.env.FAL_POLLING_ENABLED;
  process.env.FAL_POLLING_ENABLED = 'false';
  assert.equal(getProviderAsyncAdapter('fal').pollingEnabled, false);
  if (previous === undefined) delete process.env.FAL_POLLING_ENABLED;
  else process.env.FAL_POLLING_ENABLED = previous;
});
