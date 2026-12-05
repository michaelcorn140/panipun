const { send, makeToken, safeEqual, setSession, sameOrigin, readBody, SESSION_HOURS } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'Bad origin' });
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return send(res, 500, { error: 'ADMIN_PASSWORD is not set in Vercel' });
  let body;
  try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request' }); }
  if (!body || typeof body.password !== 'string' || !safeEqual(body.password, pass)) {
    await new Promise(r => setTimeout(r, 900)); // slow down guessing
    return send(res, 401, { error: 'Wrong password' });
  }
  setSession(req, res, makeToken(), SESSION_HOURS * 3600);
  send(res, 200, { ok: true });
};
