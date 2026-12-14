// Tests for the login rules. Run: node test/auth.test.js
const assert = require('assert');

process.env.SESSION_SECRET = 'test-secret-that-is-long-enough-1234567890';
process.env.HUB_PASSCODE = 'correct horse battery staple';
process.env.LEADER_NAMES = 'Avery, Rowan ,Jordan';
const L = require('../api/_lib');

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

test('leader names are trimmed and listed', () => {
  assert.deepStrictEqual(L.leaders(), ['Avery', 'Rowan', 'Jordan']);
});

test('the right passcode passes, wrong or empty ones do not', () => {
  assert.ok(L.checkPasscode('correct horse battery staple'));
  assert.ok(!L.checkPasscode('correct horse battery stapl'));
  assert.ok(!L.checkPasscode(''));
  assert.ok(!L.checkPasscode(undefined));
  assert.ok(!L.checkPasscode({ toString: () => 'correct horse battery staple' }));
  assert.ok(!L.checkPasscode('x'.repeat(500)));
});

test('a passcode proof works for five minutes and no longer', () => {
  const t0 = 1_000_000;
  const tok = L.passToken(t0);
  assert.ok(L.readPassToken(tok, t0 + 4 * 60e3));
  assert.ok(!L.readPassToken(tok, t0 + 6 * 60e3));
});

test('a passcode proof is not a session, and a session is not a passcode proof', () => {
  const proof = L.passToken();
  assert.strictEqual(L.readSession(proof), null);
  const session = L.makeSession('Avery');
  assert.ok(!L.readPassToken(session));
});

test('a session carries the leader name', () => {
  assert.deepStrictEqual(L.readSession(L.makeSession('Rowan')), { name: 'Rowan' });
});

test('a session expires after seven days', () => {
  const t0 = 5_000_000;
  const s = L.makeSession('Avery', t0);
  assert.ok(L.readSession(s, t0 + 6 * 864e5));
  assert.strictEqual(L.readSession(s, t0 + 8 * 864e5), null);
});

test('a tampered session is rejected', () => {
  const s = L.makeSession('Avery');
  const [payload, sig] = s.split('.');
  const forged = Buffer.from(JSON.stringify({ k: 'session', n: 'Jordan', e: Date.now() + 1e9 })).toString('base64url');
  assert.strictEqual(L.readSession(forged + '.' + sig), null);
  assert.strictEqual(L.readSession(payload + '.' + sig.slice(0, -2) + 'xx'), null);
  assert.strictEqual(L.readSession(payload), null);
  assert.strictEqual(L.readSession('garbage'), null);
  assert.strictEqual(L.readSession(undefined), null);
});

test('removing a leader from the list ends their session at once', () => {
  const s = L.makeSession('Jordan');
  assert.ok(L.readSession(s));
  process.env.LEADER_NAMES = 'Avery,Rowan';
  assert.strictEqual(L.readSession(s), null);
  process.env.LEADER_NAMES = 'Avery, Rowan ,Jordan';
});

test('changing the secret signs everyone out', () => {
  const s = L.makeSession('Avery');
  process.env.SESSION_SECRET = 'a-different-secret-that-is-long-enough-99999';
  assert.strictEqual(L.readSession(s), null);
  process.env.SESSION_SECRET = 'test-secret-that-is-long-enough-1234567890';
  assert.ok(L.readSession(s));
});

test('a short secret is refused', () => {
  const keep = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = 'short';
  assert.throws(() => L.makeSession('Avery'), /SESSION_SECRET/);
  process.env.SESSION_SECRET = keep;
});

test('the cookie is locked down', () => {
  delete process.env.LOCAL_DEV;
  const c = L.sessionCookie('Avery');
  assert.ok(c.startsWith('hub_session='));
  assert.ok(/HttpOnly/.test(c) && /Secure/.test(c) && /SameSite=Lax/.test(c));
  assert.ok(/Max-Age=604800/.test(c));
});

test('who() reads the cookie from a request', () => {
  const s = L.makeSession('Avery');
  assert.deepStrictEqual(L.who({ headers: { cookie: `other=1; hub_session=${s}; more=2` } }), { name: 'Avery' });
  assert.strictEqual(L.who({ headers: {} }), null);
  assert.strictEqual(L.who({ headers: { cookie: 'hub_session=nope' } }), null);
});

test('five wrong guesses lock an address for ten minutes', () => {
  const ip = '203.0.113.9', t0 = 9_000_000;
  for (let i = 0; i < 4; i++) L.noteFail(ip, t0 + i);
  assert.ok(!L.isLimited(ip, t0 + 10));
  L.noteFail(ip, t0 + 5);
  assert.ok(L.isLimited(ip, t0 + 100));
  assert.ok(!L.isLimited(ip, t0 + L.WINDOW_MS + 1000));
});

test('a good sign-in clears the guess count', () => {
  const ip = '203.0.113.10', t0 = 9_500_000;
  for (let i = 0; i < 3; i++) L.noteFail(ip, t0);
  L.clearFails(ip);
  for (let i = 0; i < 4; i++) L.noteFail(ip, t0);
  assert.ok(!L.isLimited(ip, t0));
});

test('the client address comes from the forwarding header first', () => {
  assert.strictEqual(L.clientIp({ headers: { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' }, socket: {} }), '198.51.100.7');
  assert.strictEqual(L.clientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
});

console.log(`\n${n} login tests passed`);
