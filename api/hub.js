const L = require('./_lib');
const D = require('./_data');

// Everything a signed-in leader sees comes through here. The web pages themselves hold no
// leader information, so nothing private is visible without the passcode.
module.exports = async (req, res) => {
  if (req.method !== 'GET') return L.send(res, 405, { error: 'Use GET.' });
  try {
    const me = L.who(req);
    if (!me) return L.send(res, 401, { error: 'Please sign in.' });
    L.send(res, 200, { me, ...D.getHub() });
  } catch (e) {
    L.send(res, 500, { error: e.message });
  }
};
