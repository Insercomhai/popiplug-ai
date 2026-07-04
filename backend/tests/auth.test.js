import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from '../src/middleware/auth.js';
import { createJwt, verifyJwt } from '../src/services/token.service.js';
import { generateTotpSecret, totpCode, verifyTotp } from '../src/services/totp.service.js';

test('creates and verifies access and refresh JWTs', () => {
  process.env.JWT_SECRET = 'test-access-secret-with-more-than-32-chars';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-with-more-than-32-chars';
  const access = createJwt({ sub: 'user_1', email: 'a@b.com' }, { kind: 'access', expiresIn: 60 });
  const refresh = createJwt({ sub: 'user_1', email: 'a@b.com' }, { kind: 'refresh', expiresIn: 60 });
  assert.equal(verifyJwt(access, 'access').sub, 'user_1');
  assert.equal(verifyJwt(refresh, 'refresh').sub, 'user_1');
  assert.equal(verifyJwt(access, 'refresh'), null);
});

test('hashes passwords with bcrypt and verifies them', async () => {
  const hash = await hashPassword('StrongPassword123');
  assert.equal(hash.startsWith('bcrypt$'), true);
  assert.equal(await verifyPassword('StrongPassword123', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});

test('generates and verifies TOTP codes', () => {
  const secret = generateTotpSecret();
  const code = totpCode(secret);
  assert.equal(code.length, 6);
  assert.equal(verifyTotp(secret, code), true);
  assert.equal(verifyTotp(secret, '000000'), false);
});