const crypto = require('crypto');
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
const SECRET = process.env.ADMIN_SECRET || '';
const API = 'https://blob.vercel-storage.com';
const H = (extra) => Object.assign({ authorization: 'Bearer ' + TOKEN, 'x-api-version': '7' }, extra || {});
function baseUrl() {
  const m = TOKEN.match(/^vercel_blob_rw_([^_]+)_/);
  return m ? 'https://' + m[1].toLowerCase() + '.public.blob.vercel-storage.com' : '';
}
async function put(path, body, type) {
  const r = await fetch(API + '/' + path, { method: 'PUT', headers: H({ 'x-content-type': type, 'x-add-random-suffix': '0', 'x-allow-overwrite': '1', 'x-cache-control-max-age': '60' }), body });
  if (!r.ok) throw new Error('blob put ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}
async function getJson(path, fallback) {
  const r = await fetch(baseUrl() + '/' + path + '?t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404 || r.status === 403) return fallback;
  if (!r.ok) throw new Error('blob get ' + r.status);
  return r.json();
}
async function exists(path) {
  const r = await fetch(API + '/?limit=5&prefix=' + encodeURIComponent(path), { headers: H(), cache: 'no-store' });
  if (!r.ok) throw new Error('blob list ' + r.status);
  const j = await r.json();
  return (j.blobs || []).some((b) => b.pathname === path);
}
const hashPin = (pin) => crypto.createHmac('sha256', SECRET).update(String(pin)).digest('hex');
function same(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); }
async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) s += c;
  try { return JSON.parse(s || '{}'); } catch (e) { return {}; }
}
module.exports = { exists, put, getJson, hashPin, same, body, SECRET, TOKEN };
