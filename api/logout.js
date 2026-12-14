const L = require('./_lib');

module.exports = async (req, res) => {
  L.send(res, 200, { ok: true }, { 'Set-Cookie': L.clearCookie() });
};
