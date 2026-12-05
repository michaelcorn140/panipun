const { send, setSession } = require('./_lib');

module.exports = async (req, res) => {
  setSession(req, res, '', 0);
  send(res, 200, { ok: true });
};
