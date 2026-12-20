import assert from 'node:assert/strict';
import test from 'node:test';
import { AiProviderManager } from '../src/providers/provider-manager.js';
import { ProviderAdapter, getProviderCredential, maskSecrets, providerRuntimeConfig, validateOutputUrl } from '../src/services/provider-adapter.service.js';

test('provider credentials missing are rejected without exposing secrets', () => {
  assert.throws(() => getProviderCredential('stability', { STABILITY_API_KEY: '' }), /missing/);
  assert.deepEqual(maskSecrets({ apiKey: 'sk-secret-value', nested: { token: 'abcdef1234567890' }, prompt: 'ok' }), { apiKey: 'sk-s...alue', nested: { token: 'abcd...7890' }, prompt: 'ok' });
});

test('provider runtime config reads retry fallback usage and cost flags', () => {
  const config = providerRuntimeConfig({ PROVIDER_TIMEOUT_SECONDS: '9', PROVIDER_MAX_RETRIES: '3', PROVIDER_FALLBACK_ENABLED: 'false', PROVIDER_USAGE_TRACKING_ENABLED: 'true', PROVIDER_COST_TRACKING_ENABLED: 'true' });
  assert.equal(config.timeoutMs, 9000);
  assert.equal(config.maxRetries, 3);
  assert.equal(config.fallbackEnabled, false);
  assert.equal(config.usageTrackingEnabled, true);
  assert.equal(config.costTrackingEnabled, true);
});

test('blocks private provider output URLs and accepts public URLs', () => {
  assert.equal(validateOutputUrl('https://cdn.example.com/output.png'), 'https://cdn.example.com/output.png');
  assert.throws(() => validateOutputUrl('http://127.0.0.1/output.png'), /private host/);
  assert.throws(() => validateOutputUrl('file:///tmp/output.png'), /protocol/);
});

test('provider adapter executes and returns validated output', async () => {
  const provider = new ProviderAdapter({ id: 'test-image', provider: 'custom', name: 'Test Image', category: 'image', capabilities: ['text-to-image'], execute: async () => ({ type: 'image', output: ['https://cdn.example.com/a.png'] }) }).toProvider();
  const result = await provider.execute({ operation: 'text-to-image', payload: { prompt: 'x' }, context: { traceId: 'test' } });
  assert.equal(result.type, 'image');
});

test('provider manager fallback supports real adapter failures', async () => {
  const manager = new AiProviderManager();
  manager.register({ id: 'bad-real', name: 'Bad', category: 'image', priority: 1, async execute() { throw Object.assign(new Error('bad'), { code: 'provider_failed' }); } });
  const good = new ProviderAdapter({ id: 'good-real', provider: 'custom', name: 'Good', category: 'image', priority: 2, execute: async () => ({ output: ['https://cdn.example.com/good.png'] }) }).toProvider();
  good.enabled = true;
  manager.register(good);
  const result = await manager.execute('image', 'text-to-image', { prompt: 'x' });
  assert.equal(result.provider, 'good-real');
  assert.equal(result.attempts[0].status, 'error');
});

test('video voice and music adapters can be represented as provider executions', async () => {
  const kinds = ['video', 'voice', 'music'];
  for (const category of kinds) {
    const provider = new ProviderAdapter({ id: `${category}-test`, provider: 'custom', name: category, category, execute: async () => ({ type: category, outputUrl: `https://cdn.example.com/${category}.bin` }) }).toProvider();
    const result = await provider.execute({ operation: `${category}-generate`, payload: {}, context: {} });
    assert.equal(result.type, category);
  }
});

