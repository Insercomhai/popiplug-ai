import assert from 'node:assert/strict';
import test from 'node:test';
import { extractImageOutputs, isImageJob, normalizeImageMime, validateProviderOutputUrl } from '../src/services/image-worker.service.js';

test('detects image worker job types', () => {
  assert.equal(isImageJob({ type: 'image-generate' }), true);
  assert.equal(isImageJob({ type: 'background-removal' }), true);
  assert.equal(isImageJob({ type: 'face-restoration' }), true);
  assert.equal(isImageJob({ type: 'text-completion' }), false);
});

test('extracts and deduplicates provider image outputs', () => {
  const outputs = extractImageOutputs({
    result: {
      output: ['https://cdn.example.com/a.png', { url: 'https://cdn.example.com/b.webp', width: 1024 }],
      images: [{ outputUrl: 'https://cdn.example.com/a.png' }]
    },
    images: [{ src: 'https://cdn.example.com/c.jpg' }]
  });

  assert.deepEqual(outputs.map((item) => item.url), [
    'https://cdn.example.com/a.png',
    'https://cdn.example.com/b.webp',
    'https://cdn.example.com/c.jpg'
  ]);
  assert.equal(outputs[1].width, 1024);
});

test('validates provider output URLs for safe downloads', () => {
  assert.equal(validateProviderOutputUrl('https://cdn.example.com/image.png'), 'https://cdn.example.com/image.png');
  assert.throws(() => validateProviderOutputUrl('http://cdn.example.com/image.png'), /HTTPS/);
  assert.throws(() => validateProviderOutputUrl('https://localhost/image.png'), /private host/);
  assert.throws(() => validateProviderOutputUrl('https://192.168.1.2/image.png'), /private host/);
});

test('normalizes image MIME types and rejects unsupported outputs', () => {
  assert.equal(normalizeImageMime('image/png; charset=binary'), 'image/png');
  assert.equal(normalizeImageMime('', 'https://cdn.example.com/image.jpg'), 'image/jpeg');
  assert.equal(normalizeImageMime('', 'https://cdn.example.com/image.webp'), 'image/webp');
  assert.throws(() => normalizeImageMime('application/json', 'https://cdn.example.com/result.json'), /Unsupported provider image MIME type/);
});