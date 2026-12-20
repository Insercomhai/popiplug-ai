import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWaveformSamples, getPreviewRoute, parsePdfPageCount } from '../src/services/media-preview-router.service.js';

test('routes media previews by MIME type and avatar kind', () => {
  assert.equal(getPreviewRoute({ mimeType: 'video/mp4' }), 'video');
  assert.equal(getPreviewRoute({ mimeType: 'audio/mpeg' }), 'audio');
  assert.equal(getPreviewRoute({ mimeType: 'application/pdf' }), 'document');
  assert.equal(getPreviewRoute({ mimeType: 'image/png', kind: 'generated-avatar' }), 'avatar');
  assert.equal(getPreviewRoute({ mimeType: 'application/json' }), null);
});

test('builds deterministic audio waveform samples', () => {
  const samples = buildWaveformSamples(Buffer.from([0, 32, 64, 96, 128, 160, 192, 224, 255]), 4);
  assert.equal(samples.length, 4);
  assert.ok(samples.every((sample) => sample >= 0 && sample <= 1));
  assert.deepEqual(samples, buildWaveformSamples(Buffer.from([0, 32, 64, 96, 128, 160, 192, 224, 255]), 4));
});

test('counts PDF pages from a local-safe PDF structure', () => {
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj <</Type /Page>> endobj\n2 0 obj <</Type /Page>> endobj\n3 0 obj <</Type /Pages>> endobj');
  assert.equal(parsePdfPageCount(pdf), 2);
});