import assert from 'node:assert/strict';
import test from 'node:test';
import { AiRouter } from '../src/services/ai-router.service.js';

function manager(providers) {
  return {
    list() {
      return providers.map(({ execute, ...provider }) => provider);
    },
    getAvailable(category) {
      return providers.filter((provider) => provider.category === category && provider.enabled !== false)
        .sort((a, b) => a.priority - b.priority || b.weight - a.weight);
    }
  };
}

function provider(id, overrides = {}) {
  return {
    id,
    name: id,
    category: 'image',
    priority: 50,
    weight: 1,
    enabled: true,
    capabilities: ['text-to-image'],
    async execute() {
      return { ok: id };
    },
    ...overrides
  };
}

test('selects providers by priority and model by router decision', async () => {
  const router = new AiRouter({ manager: manager([provider('slow', { priority: 50 }), provider('fast', { priority: 10 })]) });
  router.selectModel = async () => ({ id: 'model_1', slug: 'flux-fast', creditsCost: 2, provider: { code: 'fast' } });
  const result = await router.execute('image', 'text-to-image', { prompt: 'test' }, { maxRetries: 0 });
  assert.equal(result.provider, 'fast');
  assert.equal(result.model, 'flux-fast');
});

test('falls back automatically when a provider fails', async () => {
  const router = new AiRouter({ manager: manager([
    provider('broken', { priority: 1, async execute() { throw Object.assign(new Error('failed'), { code: 'provider_failed' }); } }),
    provider('backup', { priority: 2, async execute() { return { ok: true }; } })
  ]) });
  router.selectModel = async () => null;
  const result = await router.execute('image', 'text-to-image', {}, { maxRetries: 1 });
  assert.equal(result.provider, 'backup');
  assert.equal(result.attempts[0].status, 'error');
  assert.equal(result.attempts[1].status, 'success');
});

test('retry protection limits provider attempts', async () => {
  const router = new AiRouter({ manager: manager([
    provider('one', { priority: 1, async execute() { throw new Error('one'); } }),
    provider('two', { priority: 2, async execute() { throw new Error('two'); } }),
    provider('three', { priority: 3, async execute() { return { ok: true }; } })
  ]) });
  router.selectModel = async () => null;
  await assert.rejects(() => router.execute('image', 'text-to-image', {}, { maxRetries: 1 }), /exhausted providers/);
});

test('health monitor records availability latency errors success and timeouts', async () => {
  const router = new AiRouter({ manager: manager([provider('healthy')]) });
  await router.recordAttempt({ traceId: 'a', category: 'image', operation: 'text-to-image', provider: provider('healthy'), status: 'success', queueTimeMs: 4, runtimeMs: 20, latencyMs: 20, context: {} });
  await router.recordAttempt({ traceId: 'b', category: 'image', operation: 'text-to-image', provider: provider('healthy'), status: 'timeout', queueTimeMs: 2, runtimeMs: 100, latencyMs: 100, context: {} });
  const health = router.getProviderHealth('healthy');
  assert.equal(health.samples, 2);
  assert.equal(health.successRate, 0.5);
  assert.equal(health.timeoutRate, 0.5);
  assert.equal(health.queueTimeMs, 3);
  assert.equal(health.runtimeMs, 60);
});

test('latency optimizer prefers lower latency when priorities match', async () => {
  const router = new AiRouter({ manager: manager([provider('high-latency'), provider('low-latency')]) });
  router.health.set('high-latency', [{ status: 'success', latencyMs: 900 }]);
  router.health.set('low-latency', [{ status: 'success', latencyMs: 20 }]);
  const selected = router.selectProviders({ category: 'image', operation: 'text-to-image', optimizer: 'latency' });
  assert.equal(selected[0].id, 'low-latency');
});

test('cost optimizer prefers provider matching the selected low cost model', () => {
  const router = new AiRouter({ manager: manager([provider('openai-image'), provider('replicate-flux')]) });
  const selected = router.selectProviders({ category: 'image', operation: 'text-to-image', optimizer: 'cost', model: { creditsCost: 1, provider: { code: 'replicate' } } });
  assert.equal(selected[0].id, 'replicate-flux');
});
