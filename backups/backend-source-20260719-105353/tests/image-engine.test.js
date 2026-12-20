import assert from 'node:assert/strict';
import test from 'node:test';
import { IMAGE_STYLES, normalizeImageParams, SUPPORTED_IMAGE_MODELS, imageConfig } from '../src/services/image-engine.service.js';

test('validates text to image parameters', () => {
  const params = normalizeImageParams({ prompt: 'cinematic product photo', width: 1024, height: 768, batchSize: 2, style: 'cinematic', seed: 123 }, 'text-to-image');
  assert.equal(params.prompt, 'cinematic product photo');
  assert.equal(params.width, 1024);
  assert.equal(params.height, 768);
  assert.equal(params.batchSize, 2);
  assert.equal(params.style, 'cinematic');
  assert.equal(params.seed, '123');
});

test('validates image to image and editing operations require safe parameters', () => {
  const edit = normalizeImageParams({ prompt: 'replace jacket color', sourceImageId: 'media_1', maskImageId: 'mask_1', negativePrompt: 'blur' }, 'image-editing');
  assert.equal(edit.sourceImageId, 'media_1');
  assert.equal(edit.maskImageId, 'mask_1');
  assert.equal(edit.negativePrompt, 'blur');
});

test('supports upscaling and background removal without prompt', () => {
  assert.equal(normalizeImageParams({ sourceImageId: 'media_1' }, 'upscale').sourceImageId, 'media_1');
  assert.equal(normalizeImageParams({ sourceImageId: 'media_1' }, 'background-removal').sourceImageId, 'media_1');
});

test('rejects missing prompt for generation and blocks oversized batches', () => {
  assert.throws(() => normalizeImageParams({}, 'text-to-image'), /Prompt is required/);
  process.env.MAX_BATCH_SIZE = '2';
  assert.equal(normalizeImageParams({ prompt: 'x', batchSize: 9 }, 'text-to-image').batchSize, 2);
});

test('exposes built-in image styles and prepared model families', () => {
  assert.ok(IMAGE_STYLES.includes('photorealistic'));
  assert.ok(IMAGE_STYLES.includes('product-photography'));
  assert.ok(SUPPORTED_IMAGE_MODELS.includes('flux-dev'));
  assert.ok(SUPPORTED_IMAGE_MODELS.includes('automatic1111'));
});

test('reads image engine environment flags', () => {
  process.env.DEFAULT_IMAGE_MODEL = 'flux-dev';
  process.env.ENABLE_IMAGE_HISTORY = 'true';
  const config = imageConfig();
  assert.equal(config.defaultModel, 'flux-dev');
  assert.equal(config.history, true);
});
