import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inferCreatorIntent } from '../src/services/assistant.service.js';
import { buildNegativePrompt, optimizePrompt, validatePromptText } from '../src/services/prompt.service.js';

test('Creator Studio safe prompt validation and optimizer support multimodal prompts', () => {
  assert.throws(() => validatePromptText('<script>alert(1)</script>'), /unsafe/i);
  const optimized = optimizePrompt({ content: 'Create a cinematic product image', modality: 'image', style: 'cinematic' });
  assert.equal(optimized.prompt.includes('cinematic'), true);
  assert.equal(buildNegativePrompt(['blurry', 'blurry', 'artifacts']), 'blurry, artifacts');
});

test('Creator Copilot infers modality and operations', () => {
  assert.equal(inferCreatorIntent('Create a Pixar astronaut video').operation, 'text-to-video');
  assert.equal(inferCreatorIntent('Make a voice narration').operation, 'text-to-speech');
  assert.equal(inferCreatorIntent('Generate music for a launch').modality, 'music');
});

test('Creator Studio database models are present', () => {
  const schema = fs.readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
  for (const token of ['model CreatorProfile', 'model PromptTemplate', 'model PromptCollection', 'model PromptHistory', 'model StylePreset', 'model StyleCategory', 'model CreatorAsset', 'model CreatorFavorite', 'model CreatorFolder', 'model AssistantSession', 'model AssistantMessage']) {
    assert.equal(schema.includes(token), true, `${token} missing`);
  }
});

test('Creator Studio API routes expose required Mission 45 endpoints', () => {
  const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  for (const token of ["/api/creator", "/api/prompts", "/api/styles", "/api/assets", "/api/assistant"]) assert.equal(server.includes(token), true, `${token} missing`);
  const prompts = fs.readFileSync(new URL('../src/routes/prompts.js', import.meta.url), 'utf8');
  assert.equal(prompts.includes("router.get('/',"), true);
  assert.equal(prompts.includes("router.post('/',"), true);
  assert.equal(prompts.includes("router.put('/:id'") || prompts.includes("router.put('/:id'"), true);
  assert.equal(prompts.includes("router.delete('/:id'"), true);
  const assistant = fs.readFileSync(new URL('../src/routes/assistant.js', import.meta.url), 'utf8');
  assert.equal(assistant.includes("/chat"), true);
  assert.equal(assistant.includes("/generate"), true);
});

test('Creator services integrate platform architecture by contract', () => {
  const assistant = fs.readFileSync(new URL('../src/services/assistant.service.js', import.meta.url), 'utf8');
  for (const token of ['createJob', 'getToolCreditCost', 'executeAiRouter', 'createWorkflow', 'createPrompt', 'createNotification', 'trackAnalyticsEvent']) assert.equal(assistant.includes(token), true, `${token} missing`);
  const assets = fs.readFileSync(new URL('../src/services/asset-manager.service.js', import.meta.url), 'utf8');
  for (const token of ['canAccessMedia', 'createMediaFileRecord', 'signMediaUrl', 'creatorFavorite']) assert.equal(assets.includes(token), true, `${token} missing`);
  const dashboard = fs.readFileSync(new URL('../src/services/creator.service.js', import.meta.url), 'utf8');
  for (const token of ['getMediaUsage', 'getJobMetrics', 'workflowRun', 'notification', 'analyticsEvent']) assert.equal(dashboard.includes(token), true, `${token} missing`);
});