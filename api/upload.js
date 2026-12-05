// Stores an image in the repo as a git blob. It becomes part of the site on the next Save.
const crypto = require('crypto');
const { send, readBody, gh, guard } = require('./_lib');

const TYPES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif' };
const MAX = 3.3 * 1024 * 1024;

module.exports = async (req, res) => {
  if (!guard(req, res, 'POST')) return;
  try {
    const { type, data } = await readBody(req);
    const ext = TYPES[type];
    if (!ext) return send(res, 400, { error: 'Only WebP, JPG, PNG or GIF images' });
    if (typeof data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(data)) return send(res, 400, { error: 'Bad image data' });
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length > MAX) return send(res, 413, { error: 'Image is too large (max about 3 MB)' });
    const blob = await gh('/git/blobs', { method: 'POST', body: { content: data, encoding: 'base64' } });
    const name = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    send(res, 200, { path: 'uploads/' + name, sha: blob.sha });
  } catch (e) {
    send(res, 500, { error: e.message || 'Upload failed' });
  }
};
