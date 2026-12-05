// Shared helpers for the admin API (files starting with "_" are not routes on Vercel).
const crypto = require('crypto');

const COOKIE = 'pp_admin';
const SESSION_HOURS = 12;
const repo = () => process.env.GITHUB_REPO || 'michaelcorn140/panipun';
const branch = () => process.env.GITHUB_BRANCH || 'main';
const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function sign(exp) {
  return crypto.createHmac('sha256', secret()).update('panipun-admin:' + exp).digest('hex');
}
function makeToken() {
  const exp = Date.now() + SESSION_HOURS * 3600e3;
  return exp + '.' + sign(exp);
}
function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function verifyToken(tok) {
  if (!tok || !secret()) return false;
  const [exp, sig] = String(tok).split('.');
  if (!exp || !sig || !(+exp > Date.now())) return false;
  return safeEqual(sig, sign(exp));
}
function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function isSecure(req) {
  return (req.headers['x-forwarded-proto'] || '').includes('https') || !/^(localhost|127\.)/.test(req.headers.host || '');
}
function setSession(req, res, value, maxAge) {
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isSecure(req) ? '; Secure' : ''}`);
}
// Same-origin check against CSRF for state-changing calls.
function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}
function authed(req) {
  return verifyToken(cookies(req)[COOKIE]);
}
async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
async function gh(path, opts = {}) {
  if (!process.env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is not set in Vercel');
  const base = process.env.GITHUB_API_URL || 'https://api.github.com';
  const r = await fetch(`${base}/repos/${repo()}${path}`, {
    method: opts.method || 'GET',
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'panipun-admin',
      'Content-Type': 'application/json',
    },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('GitHub: ' + (j.message || r.status));
  return j;
}
// Guard used by every protected route. Returns true when the request may continue.
function guard(req, res, method) {
  if (req.method !== method) { send(res, 405, { error: 'Method not allowed' }); return false; }
  if (!sameOrigin(req)) { send(res, 403, { error: 'Bad origin' }); return false; }
  if (!authed(req)) { send(res, 401, { error: 'Please log in again' }); return false; }
  return true;
}

module.exports = { COOKIE, SESSION_HOURS, repo, branch, send, makeToken, safeEqual, setSession, sameOrigin, authed, readBody, gh, guard };
