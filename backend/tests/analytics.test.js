import test from 'node:test';
import assert from 'node:assert/strict';
import { hashAnalyticsValue, sanitizeAnalyticsMetadata, startOfDay } from '../src/services/analytics.service.js';

test('analytics metadata removes sensitive values', () => {
  const result = sanitizeAnalyticsMetadata({ email: 'a@example.com', password: 'secret', tool: 'image', count: 2, nested: { token: 'x' } });
  assert.equal(result.email, undefined);
  assert.equal(result.password, undefined);
  assert.equal(result.tool, 'image');
  assert.equal(result.count, '2');
  assert.equal(result.nested, '[object]');
});

test('analytics hashing is deterministic and does not expose raw value', () => {
  const first = hashAnalyticsValue('127.0.0.1');
  const second = hashAnalyticsValue('127.0.0.1');
  assert.equal(first, second);
  assert.notEqual(first, '127.0.0.1');
  assert.equal(first.length, 64);
});

test('startOfDay normalizes UTC date', () => {
  const date = startOfDay(new Date('2026-07-04T15:20:10.000Z'));
  assert.equal(date.toISOString(), '2026-07-04T00:00:00.000Z');
});
