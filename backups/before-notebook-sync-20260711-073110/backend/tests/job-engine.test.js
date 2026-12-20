import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBackoffMs, inferCategory, JOB_EVENTS, JOB_PRIORITIES, JOB_STATES } from '../src/services/job-engine.service.js';
import { normalizePriority, priorityScore } from '../src/services/queue.service.js';

test('job engine exposes required lifecycle states and events', () => {
  assert.equal(JOB_STATES.includes('queued'), true);
  assert.equal(JOB_STATES.includes('refunded'), true);
  assert.equal(JOB_EVENTS.includes('job.completed'), true);
});

test('job priority normalizes plans and ranks priority scores', () => {
  assert.equal(normalizePriority('invalid'), 'normal');
  assert.equal(normalizePriority(null, { plan: 'premium' }), 'high');
  assert.equal(JOB_PRIORITIES.includes('critical'), true);
  assert.equal(priorityScore('critical') < priorityScore('background'), true);
});

test('retry backoff grows exponentially with cap', () => {
  assert.equal(computeBackoffMs(1, 1000), 1000);
  assert.equal(computeBackoffMs(3, 1000), 4000);
});

test('job type infers provider category', () => {
  assert.equal(inferCategory('text-to-video'), 'video');
  assert.equal(inferCategory('voice-clone'), 'voice');
  assert.equal(inferCategory('music-generator'), 'music');
  assert.equal(inferCategory('talking-avatar'), 'avatar');
  assert.equal(inferCategory('text-to-image'), 'image');
});
