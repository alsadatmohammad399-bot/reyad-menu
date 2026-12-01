const { exists, put, getJson, hashPin, same, body, SECRET, TOKEN } = require('./_lib');
const SETUP_HASH = process.env.SETUP_HASH || '';
const codeHash = (c) => hashPin('setup:' + String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function clean(s) {
  const t = (v, n) => String(v == null ? '' : v).slice(0, n);
  const num = (v) => (v === '' || v == null || isNaN(+v) ? null : Math.max(0, Math.round(+v * 100) / 100));
  const url = (v) => (/^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\//i.test(v || '') ? String(v).slice(0, 300) : '');
  const out = { edits: {}, added: [], offers: [], updated: new Date().toISOString() };
  Object.keys(s.edits || {}).slice(0, 300).forEach((k) => {
    const e = s.edits[k] || {}; const o = {};
    if (e.hidden) o.hidden = true;
    if (e.name) o.name = t(e.name, 120);
    if (num(e.price) !== null) o.price = num(e.price);
    if (url(e.photo)) o.photo = url(e.photo);
    if (Object.keys(o).length) out.edits[t(k, 40)] = o;
  });
  (s.added || []).slice(0, 300).forEach((a) => { if (a && a.name) out.added.push({ id: t(a.id, 40), cat: t(a.cat, 40), name: t(a.name, 120), price: num(a.price), note: t(a.note, 300), photo: url(a.photo) }); });
  (s.offers || []).slice(0, 100).forEach((a) => { if (a && a.title) out.offers.push({ id: t(a.id, 40), title: t(a.title, 120), price: num(a.price), note: t(a.note, 300), photo: url(a.photo), end: /^\d{4}-\d{2}-\d{2}$/.test(a.end || '') ? a.end : '' }); });
  return out;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!SECRET || !TOKEN) return res.status(500).json({ error: 'config' });
  const b = await body(req); const action = b.action; const pin = String(b.pin || '');
  try {
    const auth = await getJson('auth.json', null);
        if (!auth) {
      if (action === 'setup' && (await exists('auth.json'))) { await sleep(500); return res.status(403).json({ error: 'code' }); }
      if (action !== 'setup' || pin.length < 4 || pin.length > 40) { await sleep(300); return res.status(401).json({ error: 'pin' }); }
      if (!SETUP_HASH || !same(codeHash(b.code), SETUP_HASH)) { await sleep(900); return res.status(403).json({ error: 'code' }); }
      await put('auth.json', JSON.stringify({ h: hashPin(pin) }), 'application/json');
      return res.json({ ok: true });
    }
    if (!same(hashPin(pin), auth.h)) { await sleep(800); return res.status(401).json({ error: 'pin' }); }
    if (action === 'login') return res.json({ ok: true, state: await getJson('state.json', { edits: {}, added: [], offers: [] }) });
    if (action === 'save') { const s = clean(b.state || {}); await put('state.json', JSON.stringify(s), 'application/json'); return res.json({ ok: true, state: s }); }
    if (action === 'upload') {
      const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(b.data || '');
      if (!m || m[2].length > 1500000) return res.status(400).json({ error: 'image' });
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      const r = await put('img/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext, Buffer.from(m[2], 'base64'), 'image/' + m[1]);
      return res.json({ ok: true, url: r.url });
    }
    if (action === 'changepin') {
      const np = String(b.newpin || ''); if (np.length < 4 || np.length > 40) return res.status(400).json({ error: 'newpin' });
      await put('auth.json', JSON.stringify({ h: hashPin(np) }), 'application/json'); return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'action' });
  } catch (e) { return res.status(500).json({ error: 'server', detail: String(e.message || e).slice(0, 160) }); }
};
