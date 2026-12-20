import assert from 'node:assert/strict';
import test from 'node:test';
import { AiProviderManager } from '../src/providers/provider-manager.js';

test('executes the enabled provider with highest priority', async () => {
  const manager = new AiProviderManager();
  manager.register({
    id: 'slow',
    name: 'Slow',
    category: 'image',
    priority: 50,
    async execute() {
      return { ok: 'slow' };
    }
  });
  manager.register({
    id: 'fast',
    name: 'Fast',
    category: 'image',
    priority: 10,
    async execute() {
      return { ok: 'fast' };
    }
  });

  const response = await manager.execute('image', 'text-to-image', { prompt: 'test' });
  assert.equal(response.provider, 'fast');
  assert.deepEqual(response.result, { ok: 'fast' });
});

test('falls back when the first provider fails', async () => {
  const manager = new AiProviderManager();
  manager.register({
    id: 'broken',
    name: 'Broken',
    category: 'video',
    priority: 10,
    async execute() {
      throw Object.assign(new Error('auth failed'), { code: 'auth_failed' });
    }
  });
  manager.register({
    id: 'backup',
    name: 'Backup',
    category: 'video',
    priority: 20,
    async execute() {
      return { id: 'job-1' };
    }
  });

  const response = await manager.execute('video', 'text-to-video', { prompt: 'test' });
  assert.equal(response.provider, 'backup');
  assert.equal(response.attempts[0].status, 'error');
  assert.equal(response.attempts[1].status, 'success');
});

test('returns a provider error when no provider is enabled', async () => {
  const manager = new AiProviderManager();
  manager.register({
    id: 'disabled',
    name: 'Disabled',
    category: 'voice',
    enabled: false,
    async execute() {
      return {};
    }
  });

  await assert.rejects(
    () => manager.execute('voice', 'text-to-speech', {}),
    /No enabled AI provider/
  );
});

test('records timeout failures and continues fallback', async () => {
  const manager = new AiProviderManager();
  manager.register({
    id: 'timeout',
    name: 'Timeout',
    category: 'music',
    priority: 10,
    timeoutMs: 1,
    async execute({ signal }) {
      await new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('timeout')));
      });
    }
  });
  manager.register({
    id: 'backup',
    name: 'Backup',
    category: 'music',
    priority: 20,
    async execute() {
      return { status: 'created' };
    }
  });

  const response = await manager.execute('music', 'music-generator', {});
  assert.equal(response.provider, 'backup');
  assert.equal(response.attempts[0].status, 'error');
});
