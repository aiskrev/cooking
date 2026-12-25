// Какво отговаря живият сайт на приложението: каталогът /mobile/v1 и файловете за връзките. Само GET заявки, нищо не се променя.
// Употреба: node scripts/mobile/check-live.mjs [--site https://…] [--team <Apple Team ID>] [--cert <SHA-256 от Play App Signing>] [--csv <файл>] [--require]
//   --require: грешка и когато маршрутът още не е публикуван (след разрешено качване).
import crypto from 'node:crypto';
import fs from 'node:fs';
import { checkAasa, checkAssetLinks } from './links-rules.mjs';
const opt = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const SITE = opt('site') ?? 'https://recipes.ai-commercestudio.com', need = process.argv.includes('--require');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rows = [], bad = [];

/** Мрежов отказ, липсващ маршрут, страница вместо JSON и защитна страница на Cloudflare са различни неща. */
async function get(path) {
  const at = new Date().toISOString();
  try {
    const r = await fetch(SITE + path, { redirect: 'manual', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'moderna-kuhnya-check' } });
    const body = await r.text(), h = (n) => r.headers.get(n) ?? '';
    const type = h('content-type');
    let json; try { json = JSON.parse(body); } catch { /* не е JSON */ }
    const kind = h('cf-mitigated') || (/cloudflare/i.test(h('server')) && [403, 429, 503].includes(r.status) && /cf-|challenge/i.test(body)) ? 'cloudflare'
      : r.status >= 300 && r.status < 400 ? 'redirect' : r.status === 404 || r.status === 410 ? 'missing' : r.status !== 200 ? 'http-error' : json === undefined ? 'html' : 'json';
    return { at, path, status: r.status, final: r.url || SITE + path, location: h('location'), type, cache: h('cache-control'), etag: h('etag'), cf: h('cf-cache-status'), kind, body, json };
  } catch (e) { return { at, path, status: '', final: SITE + path, location: '', type: '', cache: '', etag: '', cf: '', kind: 'network', error: String(e?.cause?.code ?? e?.message ?? e) }; }
}
const note = (r, result, detail) => { rows.push([r.at, r.path, r.status, r.final, r.type, r.cache, r.etag, r.cf, r.kind, result, detail]); console.log(`${result.padEnd(7)} ${r.path}  ${r.status || r.error} ${r.type}${r.cache ? ` · ${r.cache}` : ''} → ${detail}`); if (result === 'FAIL') bad.push(r.path); };
const absent = (r) => note(r, r.kind === 'missing' && !need ? 'BLOCKED' : 'FAIL', { missing: 'маршрутът не е публикуван (истински 404)', network: `няма връзка: ${r.error}`, cloudflare: 'защитна страница на Cloudflare', redirect: `пренасочване към ${r.location}`, html: 'отговорът не е JSON', 'http-error': 'грешка на сървъра' }[r.kind]);

const m = await get('/mobile/v1/manifest.json');
if (m.kind !== 'json') absent(m);
else {
  const x = m.json, counts = Object.entries(x.locales ?? {}).map(([l, v]) => `${l} ${v.count}`).join(', ');
  note(m, /json/.test(m.type) ? 'PASS' : 'FAIL', `schema ${x.schemaVersion}/${x.minSchemaVersion}, издание ${x.releaseId}, ${x.generatedAt}, ${counts}`);
  for (const [l, v] of Object.entries(x.locales ?? {})) {
    const i = await get(v.index.url);
    if (i.kind !== 'json') { absent(i); continue; }
    note(i, sha(i.body) === v.index.sha256 && i.json.recipes.length === v.count ? 'PASS' : 'FAIL', `индекс ${l}: ${i.json.recipes.length} рецепти, отпечатъкът ${sha(i.body) === v.index.sha256 ? 'съвпада' : 'НЕ съвпада'}`);
    const pick = [...new Set([i.json.recipes[0], i.json.recipes.at(-1), i.json.recipes.find((r) => r.id === 'tikvenik')])].filter(Boolean);
    for (const r of pick) { const d = await get(r.detail.url); if (d.kind !== 'json') absent(d); else note(d, sha(d.body) === r.detail.sha256 ? 'PASS' : 'FAIL', `рецепта ${l}/${r.id}`); }
  }
}
for (const [path, check] of [['/.well-known/apple-app-site-association', (j) => checkAasa(j, opt('team'))], ['/.well-known/assetlinks.json', (j) => checkAssetLinks(j, opt('cert'))]]) {
  const r = await get(path);
  if (r.kind !== 'json') { absent(r); continue; }
  const e = check(r.json); if (!/application\/json/.test(r.type)) e.push(`MIME ${r.type}`);
  note(r, e.length ? 'FAIL' : 'PASS', e.join('; ') || 'валиден');
}
for (const path of ['/bg/recepti/tikvenik/', '/en/recipes/tikvenik/', '/bg/recepti/tikvenik', '/sitemap-index.xml']) {
  const r = await get(path); const page = path.endsWith('/') && r.status === 200;
  const canon = r.body?.match(/<link rel="canonical" href="([^"]+)"/)?.[1], langs = [...(r.body ?? '').matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((x) => `${x[1]} ${x[2]}`).join(' | ');
  const steps = new Set([...(r.body ?? '').matchAll(/id="stapka-(\d+)"/g)].map((x) => x[1])).size;
  note(r, r.kind === 'network' || Number(r.status) >= 400 ? 'FAIL' : 'PASS', page ? `canonical ${canon}; ${langs}; котви за стъпки ${steps}` : r.location ? `към ${r.location}` : 'отговаря');
}
if (opt('csv')) fs.writeFileSync(opt('csv'), '\ufeff' + [['time_utc', 'path', 'http_status', 'final_url', 'mime', 'cache_control', 'etag', 'cf_cache_status', 'kind', 'result', 'detail'], ...rows].map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n') + '\n');
process.exit(bad.length ? 1 : 0);
