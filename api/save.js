// Writes content.json (and any new uploads) to the repo in a single commit.
// Vercel then redeploys the site automatically.
const { send, readBody, gh, guard, branch } = require('./_lib');

const isStr = v => typeof v === 'string';
function check(c) {
  if (!c || typeof c !== 'object') return 'Missing content';
  for (const k of ['team', 'gallery', 'services']) if (!Array.isArray(c[k])) return 'Missing ' + k;
  if (!c.contacts || typeof c.contacts !== 'object') return 'Missing contacts';
  if (c.team.some(m => !m || !isStr(m.n) || !m.n.trim())) return 'Every member needs a name';
  if (c.gallery.some(g => !g || !isStr(g.src))) return 'Every gallery item needs an image';
  if (c.services.some(s => !s || !isStr(s.name))) return 'Every service needs a name';
  return '';
}

module.exports = async (req, res) => {
  if (!guard(req, res, 'POST')) return;
  try {
    const { content, files = [] } = await readBody(req);
    const err = check(content);
    if (err) return send(res, 400, { error: err });
    const json = JSON.stringify({ team: content.team, gallery: content.gallery, services: content.services, contacts: content.contacts }, null, 1) + '\n';
    if (json.length > 900 * 1024) return send(res, 413, { error: 'Content is too large' });
    const used = new Set(JSON.stringify(content).match(/uploads\/[\w.-]+/g) || []);
    const extra = [];
    for (const f of Array.isArray(files) ? files : []) {
      if (!f || !/^uploads\/[\w.-]+$/.test(f.path) || !/^[0-9a-f]{40}$/.test(f.sha)) return send(res, 400, { error: 'Bad file entry' });
      if (used.has(f.path)) extra.push({ path: f.path, mode: '100644', type: 'blob', sha: f.sha });
    }
    const ref = await gh(`/git/ref/heads/${branch()}`);
    const parent = await gh(`/git/commits/${ref.object.sha}`);
    const tree = await gh('/git/trees', {
      method: 'POST',
      body: { base_tree: parent.tree.sha, tree: [{ path: 'content.json', mode: '100644', type: 'blob', content: json }, ...extra] },
    });
    const commit = await gh('/git/commits', {
      method: 'POST',
      body: { message: 'Update site content from admin panel', tree: tree.sha, parents: [ref.object.sha] },
    });
    await gh(`/git/refs/heads/${branch()}`, { method: 'PATCH', body: { sha: commit.sha } });
    send(res, 200, { ok: true, commit: commit.sha });
  } catch (e) {
    send(res, 500, { error: e.message || 'Save failed' });
  }
};
