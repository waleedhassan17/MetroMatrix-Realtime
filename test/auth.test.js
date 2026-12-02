const test = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-for-auth-tests';
const { decodeToken, protect } = require('../src/middleware/auth');

const sign = (claims) => jwt.sign({ id: 'u1', userType: 'user', ...claims }, process.env.JWT_SECRET, { expiresIn: '15m' });

test('an access token is accepted', () => {
  assert.equal(decodeToken(sign({ typ: 'access' })).id, 'u1');
});

test('a token minted before `typ` existed is still accepted', () => {
  assert.equal(decodeToken(sign({})).role, 'user');
});

test('refresh and sign-in challenge tokens are refused', () => {
  assert.throws(() => decodeToken(sign({ typ: 'refresh' })), /not an access token/);
  assert.throws(() => decodeToken(sign({ typ: 'mfa' })), /not an access token/);
});

test('the REST guard answers 401 for a refresh token', () => {
  const req = { headers: { authorization: `Bearer ${sign({ typ: 'refresh' })}` } };
  let status = null;
  const res = { status(c) { status = c; return this; }, json() { return this; } };
  let passed = false;
  protect(req, res, () => { passed = true; });
  assert.equal(status, 401);
  assert.equal(passed, false);
});
