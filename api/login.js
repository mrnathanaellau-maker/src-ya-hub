const L = require('./_lib');

// Two steps, one address:
//   1. { passcode }        -> { ok, token, names }   (the passcode was right; pick your name)
//   2. { token, name }     -> sets the session cookie
// The leader names are only revealed after the passcode is right.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return L.send(res, 405, { error: 'Use POST.' });
  try {
    const ip = L.clientIp(req);
    if (L.isLimited(ip)) {
      return L.send(res, 429, { error: 'Too many tries. Wait about ten minutes, then try again.' });
    }
    const { passcode, token, name } = L.body(req);

    if (token) {
      if (!L.readPassToken(token)) return L.send(res, 401, { error: 'That took too long. Enter the passcode again.' });
      if (typeof name !== 'string' || !L.leaders().includes(name)) {
        return L.send(res, 400, { error: 'Pick your name from the list.' });
      }
      L.clearFails(ip);
      return L.send(res, 200, { ok: true }, { 'Set-Cookie': L.sessionCookie(name) });
    }

    if (!L.checkPasscode(passcode)) {
      L.noteFail(ip);
      await new Promise(r => setTimeout(r, 800)); // slows down guessing
      return L.send(res, 401, { error: 'That passcode didn\'t match. Try again.' });
    }
    const names = L.leaders();
    if (!names.length) return L.send(res, 500, { error: 'LEADER_NAMES is not set.' });
    L.send(res, 200, { ok: true, token: L.passToken(), names });
  } catch (e) {
    L.send(res, 500, { error: e.message });
  }
};
