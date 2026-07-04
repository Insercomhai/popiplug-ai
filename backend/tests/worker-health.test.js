import assert from 'node:assert/strict';
import test from 'node:test';
import { checkBinary, summarizeHealth, workerDeploymentConfig, WORKER_TYPES } from '../src/services/worker-health.service.js';

test('worker deployment config reads production worker environment', () => {
  const config = workerDeploymentConfig({ MEDIA_WORKERS_ENABLED: 'true', MEDIA_WORKER_CONCURRENCY: '3', MEDIA_WORKER_TYPES: 'media,video,audio', WORKER_TYPE: 'video', WORKER_HEALTHCHECK_INTERVAL_SECONDS: '45' });
  assert.equal(config.enabled, true);
  assert.equal(config.concurrency, 3);
  assert.deepEqual(config.types, ['media', 'video', 'audio']);
  assert.equal(config.workerType, 'video');
  assert.equal(config.healthcheckIntervalSeconds, 45);
});

test('worker type selection includes production media workers', () => {
  for (const type of ['media', 'image', 'video', 'audio', 'document']) assert.equal(WORKER_TYPES.includes(type), true);
});

test('missing PDF renderer is optional for worker health', async () => {
  const check = await checkBinary({ name: 'pdfRenderer', command: '', optional: true });
  assert.equal(check.status, 'optional');
  assert.equal(check.optional, true);
});

test('missing required binary returns health error', async () => {
  const check = await checkBinary({ name: 'missing', command: 'definitely-not-a-popiplug-command', timeoutMs: 50 });
  assert.equal(check.status, 'error');
});

test('health summary allows optional PDF renderer but fails required checks', () => {
  assert.equal(summarizeHealth({ ffmpeg: { status: 'ok' }, ffprobe: { status: 'ok' }, pdfRenderer: { status: 'optional_unavailable' }, database: { status: 'ok' }, queue: { status: 'ok' }, storage: { status: 'ok' } }), 'ok');
  assert.equal(summarizeHealth({ ffmpeg: { status: 'error' }, ffprobe: { status: 'ok' }, database: { status: 'ok' }, queue: { status: 'ok' }, storage: { status: 'ok' } }), 'error');
});
