const L = require('./_lib');
const D = require('./_data');

// Everything a signed-in leader sees comes through here. The web pages themselves hold no
// leader information, so nothing private is visible without the passcode.
module.exports = async (req, res) => {
  if (req.method !== 'GET') return L.send(res, 405, { error: 'Use GET.' });
  try {
    const me = L.who(req);
    if (!me) return L.send(res, 401, { error: 'Please sign in.' });
    const refresh = /(^|[?&])refresh=1(&|$)/.test(req.url || '');
    L.send(res, 200, { me, ...(await D.getHub({ refresh, leaders: L.leaders() })) });
  } catch (e) {
    // Notion is on but failed: say so plainly. Never show demo data in its place.
    L.send(res, 502, { error: 'Could not reach Notion. ' + e.message });
  }
};
