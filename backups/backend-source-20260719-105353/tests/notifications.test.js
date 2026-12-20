import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultNotificationPreferences, notificationCategory, NOTIFICATION_TYPES, sanitizeTemplate, shouldSendEmail } from '../src/services/notification.service.js';

test('notification service exposes required platform events', () => {
  assert.equal(NOTIFICATION_TYPES.includes('job_completed'), true);
  assert.equal(NOTIFICATION_TYPES.includes('payment_failed'), true);
  assert.equal(NOTIFICATION_TYPES.includes('marketplace_sale'), true);
  assert.equal(NOTIFICATION_TYPES.includes('security_login_alert'), true);
  assert.equal(NOTIFICATION_TYPES.includes('admin_announcement'), true);
});

test('notification categories map product areas', () => {
  assert.equal(notificationCategory('job_failed'), 'job');
  assert.equal(notificationCategory('credits_purchased'), 'billing');
  assert.equal(notificationCategory('marketplace_purchase'), 'marketplace');
  assert.equal(notificationCategory('new_comment'), 'community');
  assert.equal(notificationCategory('password_changed'), 'security');
});

test('template sanitizer strips executable content', () => {
  const clean = sanitizeTemplate('<p onclick="x()">Hello</p><script>alert(1)</script><a href="javascript:bad()">x</a>');
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('onclick='), false);
});

test('security emails remain enabled even when user disables email', () => {
  const prefs = { ...defaultNotificationPreferences(), email: false, securityEmails: false };
  assert.equal(shouldSendEmail(prefs, 'security_login_alert'), true);
  assert.equal(shouldSendEmail(prefs, 'job_completed'), false);
});
