// Изолиран каталог за тестове: копие на експорта с промени в паметта. Живият сайт и рецептите не се пипат.
// node e2e/fixture-server.mjs <експорт> <порт>   – режимът се сменя с GET /__mode/<име>, броячът се чете от /__stats
// API=http://127.0.0.1:3000 – /api/ стига до истинската администрация в същата мрежа (tools/c20/f19-mobile.sh); GET /__api/<ok|down|lost>:
// down – без отговор; lost – следващата промяна се записва, но отговорът ѝ се губи. Без API профил няма (404), както на стар сайт.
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
  // Второ поредно издание (B): нова рецепта, нова стъпка най-отпред и друга корица в „Таратор“, спряна „Баница със сирене“.
  // Новата стъпка мести всички номера: започнатото по издание А готвене не бива да се премести с тях.
  b: release('test-b', (index, l, h) => {
    const t = index.recipes.find((r) => r.id === 'tarator'); const d = h.detail(t);
    const title = l === 'bg' ? 'Таратор, второ издание' : 'Tarator, second release';
    t.title = d.title = title;
    d.steps = [{ n: 1, title: l === 'bg' ? 'Нова първа стъпка' : 'New first step', text: l === 'bg' ? 'Измийте краставиците.' : 'Wash the cucumbers.' }, ...d.steps.map((s) => ({ ...s, n: s.n + 1 }))];
    t.steps = d.steps.length; d.cover = d.hero = d.photos.length - 1; t.image = [d.photos.at(-1).src[0][1], d.photos.at(-1).w, d.photos.at(-1).h]; h.put(t, d);
    const n = structuredClone(index.recipes.find((r) => r.id === 'tikvenik')), nd = h.detail(n); n.id = 'testova-recepta'; n.url = n.url.replace('tikvenik', n.id); n.title = l === 'bg' ? 'Тестова рецепта за телефона' : 'Phone test recipe';
    h.put(n, { ...nd, id: n.id, url: n.url, title: n.title }); index.recipes.unshift(n);
    drop(index, 'banitsa-sas-sirene');
  }),
  // Две рецепти с един идентификатор: отпечатъците са верни, съдържанието не е.
  duplicate: release('test-duplicate', (index) => { index.recipes[1] = structuredClone(index.recipes[0]); }),
};
// Прекъсване по средата: българският индекс на новото издание се сваля, английският – не.
releases.half = releases.b;
const API = process.env.API; let api = 'ok'; const sent = []; // ключовете на операциите по заявки: повторената заявка е със същите
if (API && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(API)) throw new Error('API: само местен адрес');
async function forward(req, res, url) {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (!API) return send(res, 404, '{}');
  if (api === 'down') return req.socket.destroy();
  const { host: _h, connection: _c, 'content-length': _l, 'accept-encoding': _e, ...headers } = req.headers;
  const r = await fetch(API + req.url, { method: req.method, headers, ...(body.length ? { body } : {}) }), text = await r.text();
  if (url.endsWith('/ops')) sent.push({ keys: JSON.parse(body.toString()).ops.map((o) => o.key), lost: api === 'lost' });
  if (api === 'lost' && url.endsWith('/ops')) { api = 'ok'; return req.socket.destroy(); }
  return send(res, r.status, text, r.headers.get('content-type') ?? 'application/json', r.headers.has('retry-after') ? { 'retry-after': r.headers.get('retry-after') } : {});
}
let mode = 'base', stats = { requests: 0, bytes: 0, paths: {} };
const send = (res, code, body, type = 'application/json', head = {}) => { const b = Buffer.from(body); stats.bytes += b.length; res.writeHead(code, { 'content-type': type, 'content-length': b.length, ...head }); res.end(b); };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  if (url.startsWith('/__mode/')) { mode = url.slice(8); return send(res, 200, mode); }
  if (url === '/__stats') { const s = JSON.stringify(stats); stats = { requests: 0, bytes: 0, paths: {} }; return send(res, 200, s); }
  if (url.startsWith('/__api/')) { api = url.slice(7); return send(res, 200, api); }
  if (url === '/__sent') return send(res, 200, JSON.stringify(sent));
  stats.requests++; stats.paths[url] = (stats.paths[url] ?? 0) + 1;
  if (url.startsWith('/api/')) return forward(req, res, url).catch(() => req.socket.destroy());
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
    if (mode === 'html') return send(res, 200, '<!doctype html><title>Just a moment...</title>', 'text/html; charset=utf-8');
    if (mode === 'baddate') return send(res, 200, JSON.stringify({ ...JSON.parse(releases.b.manifest), releaseId: 'baddate', generatedAt: 'утре' }));
    const etag = `"${sha(now.manifest).slice(0, 16)}"`;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
    return send(res, 200, now.manifest, undefined, { etag });
  }
  if (url === `/mobile/v1/bg/index.${'a'.repeat(16)}.json`) return send(res, 200, file(base.locales.bg.index.url));
  if (mode === 'half' && url.startsWith('/mobile/v1/en/index.')) { res.writeHead(200, { 'content-type': 'application/json', 'content-length': 900000 }); res.write('{"schemaVersion":1,'); return setTimeout(() => res.destroy(), 300); }
  if (url.startsWith('/mobile/v1/')) { try { return send(res, 200, now.files.get(url) ?? file(url)); } catch { return send(res, 404, '{}'); } }
  if (/^\/_astro\/[A-Za-z0-9._-]+\.webp$/.test(url)) {
    if (mode === 'noimages') return send(res, 503, 'x', 'text/plain');
    const f = path.join(CACHE, path.basename(url));
    if (!fs.existsSync(f)) { const r = await fetch(SITE + url).catch(() => null); if (!r?.ok) return send(res, r?.status ?? 502, 'x', 'text/plain'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
    return req.method === 'HEAD' ? (res.writeHead(200, { 'content-type': 'image/webp', 'content-length': fs.statSync(f).size }), res.end()) : send(res, 200, fs.readFileSync(f), 'image/webp');
  }
  send(res, 404, 'x', 'text/plain');
}).listen(Number(port), '0.0.0.0', () => console.log(`fixture ${port}: ${base.releaseId}`));
