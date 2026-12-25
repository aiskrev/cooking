// Изолиран каталог за тестове: копие на експорта с промени в паметта. Живият сайт и рецептите не се пипат.
// node e2e/fixture-server.mjs <експорт> <порт>   – режимът се сменя с GET /__mode/<име>, броячът се чете от /__stats
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [dir, port = '8099'] = process.argv.slice(2);
const SITE = 'https://recipes.ai-commercestudio.com', CACHE = '/tmp/astro-cache'; fs.mkdirSync(CACHE, { recursive: true });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const base = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const file = (url) => fs.readFileSync(path.join(dir, url.replace('/mobile/v1/', '')), 'utf8');

/** Ново издание: change(index, език, помощници) → нови файлове и манифест с верни отпечатъци. */
function release(id, change) {
  const files = new Map(); const manifest = structuredClone(base); manifest.releaseId = id; manifest.generatedAt = new Date().toISOString();
  const put = (prefix, body) => { const s = JSON.stringify(body), h = sha(s), url = `${prefix}.${h.slice(0, 16)}.json`; files.set(url, s); return { url, bytes: Buffer.byteLength(s), sha256: h }; };
  for (const l of ['bg', 'en']) {
    const index = JSON.parse(file(base.locales[l].index.url));
    change(index, l, { detail: (r) => JSON.parse(file(r.detail.url)), put: (r, d) => { r.detail = put(`/mobile/v1/${l}/recipes/${r.id}`, d); } });
    manifest.locales[l] = { count: index.recipes.length, index: put(`/mobile/v1/${l}/index`, index) };
  }
  return { manifest: JSON.stringify(manifest), files };
}
const drop = (index, id) => { index.recipes = index.recipes.filter((r) => r.id !== id); const clean = (o) => { for (const [k, v] of Object.entries(o)) if (Array.isArray(v)) o[k] = v.filter((x) => x !== id); else clean(v); }; clean(index.home); };
const releases = {
  base: { manifest: JSON.stringify(base), files: new Map() },
  changed: release('test-changed', (index, l, h) => {
    const t = index.recipes.find((r) => r.id === 'tikvenik'); const d = h.detail(t);
    const title = l === 'bg' ? 'Тиквеник, обновен' : 'Pumpkin pastry, updated';
    t.title = d.title = title; h.put(t, d);
    const n = structuredClone(t); n.id = 'testova-recepta'; n.url = n.url.replace('tikvenik', n.id); n.title = l === 'bg' ? 'Тестова рецепта за телефона' : 'Phone test recipe';
    h.put(n, { ...d, id: n.id, url: n.url, title: n.title }); index.recipes.unshift(n);
    drop(index, 'banitsa-sas-sirene');
  }),
};
let mode = 'base', stats = { requests: 0, bytes: 0, paths: {} };
const send = (res, code, body, type = 'application/json', head = {}) => { const b = Buffer.from(body); stats.bytes += b.length; res.writeHead(code, { 'content-type': type, 'content-length': b.length, ...head }); res.end(b); };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  if (url.startsWith('/__mode/')) { mode = url.slice(8); return send(res, 200, mode); }
  if (url === '/__stats') { const s = JSON.stringify(stats); stats = { requests: 0, bytes: 0, paths: {} }; return send(res, 200, s); }
  stats.requests++; stats.paths[url] = (stats.paths[url] ?? 0) + 1;
  if (mode === 'down') return req.socket.destroy();
  if (mode === 'slow') await new Promise((r) => setTimeout(r, 4000));
  const now = releases[mode] ?? releases.base;
  if (url === '/mobile/v1/manifest.json') {
    if (mode === 'missing') return send(res, 404, '{}');
    if (mode === 'broken') return send(res, 200, '{"schemaVersion":1,"minSchema');
    // стар адрес: манифестът сочи индекс, който вече го няма; при втория опит сайтът дава новото издание
    if (mode === 'stale') { mode = 'changed'; const m = JSON.parse(releases.changed.manifest); m.releaseId = 'stale'; for (const l of ['bg', 'en']) { const h = 'b'.repeat(64); m.locales[l].index = { ...m.locales[l].index, sha256: h, url: `/mobile/v1/${l}/index.${h.slice(0, 16)}.json` }; } return send(res, 200, JSON.stringify(m)); }
    if (mode === 'future') return send(res, 200, JSON.stringify({ ...base, schemaVersion: 9, minSchemaVersion: 9, releaseId: 'future' }));
    if (mode === 'badhash') { const m = structuredClone(base); m.releaseId = 'badhash'; const x = m.locales.bg.index; x.sha256 = 'a'.repeat(64); x.url = `/mobile/v1/bg/index.${'a'.repeat(16)}.json`; return send(res, 200, JSON.stringify(m)); }
    const etag = `"${sha(now.manifest).slice(0, 16)}"`;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
    return send(res, 200, now.manifest, undefined, { etag });
  }
  if (url === `/mobile/v1/bg/index.${'a'.repeat(16)}.json`) return send(res, 200, file(base.locales.bg.index.url));
  if (url.startsWith('/mobile/v1/')) { try { return send(res, 200, now.files.get(url) ?? file(url)); } catch { return send(res, 404, '{}'); } }
  if (/^\/_astro\/[A-Za-z0-9._-]+\.webp$/.test(url)) {
    if (mode === 'noimages') return send(res, 503, 'x', 'text/plain');
    const f = path.join(CACHE, path.basename(url));
    if (!fs.existsSync(f)) { const r = await fetch(SITE + url).catch(() => null); if (!r?.ok) return send(res, r?.status ?? 502, 'x', 'text/plain'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
    return req.method === 'HEAD' ? (res.writeHead(200, { 'content-type': 'image/webp', 'content-length': fs.statSync(f).size }), res.end()) : send(res, 200, fs.readFileSync(f), 'image/webp');
  }
  send(res, 404, 'x', 'text/plain');
}).listen(Number(port), '0.0.0.0', () => console.log(`fixture ${port}: ${base.releaseId}`));
