import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_MODEL_CATEGORIES,
  MODEL_STATUSES,
  SUPPORTED_PROVIDER_CODES,
  normalizeCategoryPayload,
  normalizeModelPayload,
  normalizeProviderPayload,
  serializeModel,
  validateModelStatus
} from '../src/services/model-registry.service.js';

test('validates supported AI provider CRUD payloads', () => {
  const provider = normalizeProviderPayload({ name: 'OpenAI', code: 'openai', supportedCategories: 'text,image', tags: ['hosted'] });
  assert.equal(provider.code, 'openai');
  assert.deepEqual(provider.supportedCategories, ['text', 'image']);
  assert.deepEqual(provider.tags, ['hosted']);
  assert.ok(SUPPORTED_PROVIDER_CODES.includes('local-gpu'));
  assert.throws(() => normalizeProviderPayload({ name: 'Unknown Provider' }), /Unsupported AI provider/);
});

test('normalizes model CRUD payloads and model status', () => {
  const model = normalizeModelPayload({
    name: 'GPT Image 1',
    providerId: 'provider_openai',
    categoryId: 'category_image',
    status: 'active',
    creditsCost: '12',
    tags: 'image,edit',
    languages: ['en', 'pt-BR'],
    maxDuration: '8',
    contextWindow: '128000'
  });

  assert.equal(model.slug, 'gpt-image-1');
  assert.equal(model.creditsCost, 12);
  assert.equal(model.maxDuration, 8);
  assert.equal(model.contextWindow, 128000);
  assert.deepEqual(model.tags, ['image', 'edit']);
  assert.equal(validateModelStatus('maintenance'), 'maintenance');
  assert.ok(MODEL_STATUSES.includes('deprecated'));
  assert.throws(() => normalizeModelPayload({ name: 'Bad', status: 'offline' }), /Unsupported model status/);
});

test('normalizes model categories', () => {
  const category = normalizeCategoryPayload({ name: 'Video Models', sortOrder: '30' });
  assert.equal(category.slug, 'video-models');
  assert.equal(category.sortOrder, 30);
  assert.ok(DEFAULT_MODEL_CATEGORIES.some((item) => item.slug === 'video'));
});

test('serializes versions capabilities pricing and parameters', () => {
  const model = serializeModel({
    id: 'model_1',
    name: 'Kling 2.1',
    capabilities: [{ capability: { slug: 'image-to-video', name: 'Image to video' } }],
    versions: [{ version: '2.1' }],
    pricing: [{ unit: 'second', creditsCost: 4 }],
    parameters: [{ name: 'prompt', type: 'string' }]
  });

  assert.deepEqual(model.capabilities, [{ slug: 'image-to-video', name: 'Image to video' }]);
  assert.equal(model.versions[0].version, '2.1');
  assert.equal(model.pricing[0].creditsCost, 4);
  assert.equal(model.parameters[0].name, 'prompt');
});
