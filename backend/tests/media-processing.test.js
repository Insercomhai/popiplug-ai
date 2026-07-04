import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { assertProcessableImage, mediaProcessingConfig, parseThumbnailSizes, probeImageFile, THUMBNAIL_PRESETS } from '../src/services/media-processor.service.js';

test('exposes configurable thumbnail presets', () => {
  assert.equal(THUMBNAIL_PRESETS.tiny, 96);
  assert.equal(THUMBNAIL_PRESETS.small, 256);
  assert.equal(THUMBNAIL_PRESETS.medium, 512);
  assert.equal(THUMBNAIL_PRESETS.large, 1024);
  assert.deepEqual(parseThumbnailSizes('tiny,medium,unknown'), { tiny: 96, medium: 512 });
});

test('reads media processing environment defaults', () => {
  process.env.MEDIA_PROCESSING_ENABLED = 'true';
  process.env.MEDIA_THUMBNAIL_SIZES = 'small,large';
  process.env.MEDIA_CONVERT_WEBP = 'true';
  const config = mediaProcessingConfig();
  assert.equal(config.enabled, true);
  assert.equal(config.convertWebp, true);
  assert.deepEqual(config.thumbnailSizes, { small: 256, large: 1024 });
});

test('rejects unsafe or ownerless media before processing', () => {
  assert.throws(() => assertProcessableImage({ id: 'f1', mimeType: 'image/png', originalName: 'a.png', sizeBytes: 10 }), /owner/);
  assert.throws(() => assertProcessableImage({ id: 'f1', ownerId: 'u1', mimeType: 'application/json', originalName: 'a.json', sizeBytes: 10 }), /safe image/);
  process.env.MEDIA_MAX_PROCESSING_MB = '1';
  assert.throws(() => assertProcessableImage({ id: 'f1', ownerId: 'u1', mimeType: 'image/png', originalName: 'a.png', sizeBytes: 2 * 1024 * 1024 }), /size limit/);
});

test('extracts dimensions from a local fixture image', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'popiplug-media-processing-'));
  const file = path.join(dir, 'fixture.png');
  await sharp({ create: { width: 37, height: 19, channels: 4, background: '#336699ff' } }).png().toFile(file);
  const metadata = await probeImageFile(file);
  assert.equal(metadata.width, 37);
  assert.equal(metadata.height, 19);
  assert.equal(metadata.format, 'png');
  assert.equal(metadata.hasAlpha, true);
});