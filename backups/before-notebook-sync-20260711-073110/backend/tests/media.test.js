import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUpload, signMediaUrl, verifyMediaSignature, supportedStorageProviders } from '../src/services/storage.service.js';

test('media upload validation accepts allowed file', () => {
  const result = validateUpload({ originalName: 'image.png', mimeType: 'image/png', sizeBytes: 1024 });
  assert.equal(result.ext, '.png');
});

test('media upload validation rejects invalid extension', () => {
  assert.throws(() => validateUpload({ originalName: 'shell.exe', mimeType: 'application/octet-stream', sizeBytes: 10 }), /extension/);
});

test('media signed URL validates with matching payload', () => {
  const file = { id: 'media_1' };
  const url = signMediaUrl(file, { userId: 'user_1', action: 'download', expiresSeconds: 60 });
  const query = new URL(`https://x.test${url}`).searchParams;
  assert.equal(verifyMediaSignature('media_1', 'user_1', 'download', query.get('expires'), query.get('signature')), true);
});

test('storage providers include local and cloud targets', () => {
  assert.equal(supportedStorageProviders.includes('local'), true);
  assert.equal(supportedStorageProviders.includes('s3'), true);
  assert.equal(supportedStorageProviders.includes('r2'), true);
  assert.equal(supportedStorageProviders.includes('minio'), true);
});
