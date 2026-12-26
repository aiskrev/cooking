// Готов ли е сглобеният сайт за търсачки (INDEXABLE=1) или е изцяло скрит (по подразбиране).
//   node scripts/check-indexing.mjs [dist] [--hidden] [--site https://…]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const hidden = args.includes('--hidden');
const site = (args.includes('--site') ? args[args.indexOf('--site') + 1] : 'https://recipes.ai-commercestudio.com').replace(/\/+$/, '');
const dist = path.resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--site') || 'dist');
const found = new Map();
const err = (kind, where) => { if (!found.has(kind)) found.set(kind, []); found.get(kind).push(where); };
const un = (s) => s.replace(/&#38;|&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;|&#34;/g, '"').trim();

const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
const closed = /^Disallow: \/\s*$/m.test(robots);
if (hidden !== closed) err(hidden ? 'robots.txt не забранява' : 'robots.txt забранява всичко', 'robots.txt');
if (!hidden && !robots.includes(`Sitemap: ${site}/sitemap-index.xml`)) err('robots.txt не сочи картата на сайта', robots.trim());

const map = new Set();
for (const f of fs.readdirSync(dist).filter((x) => /^sitemap-\d+\.xml$/.test(x)))
  for (const m of fs.readFileSync(path.join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) map.add(un(m[1]));

const files = fs.readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html') && !f.startsWith('pagefind')).map((f) => f.replaceAll('\\', '/'));
const pages = new Map();
for (const f of files) {
  const html = fs.readFileSync(path.join(dist, f), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const one = (re) => un(re.exec(head)?.[1] ?? '');
  const url = site + '/' + f.replace(/(^|\/)index\.html$/, '$1');
  const p = {
    robots: one(/<meta name="robots" content="([^"]*)"/), canonical: one(/<link rel="canonical" href="([^"]*)"/),
    title: one(/<title>([^<]*)<\/title>/), desc: one(/<meta name="description" content="([^"]*)"/),
    alt: Object.fromEntries([...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], un(m[2])])),
  };
  pages.set(url, p);
  if (!p.robots) err('няма meta robots', f);
  if (/localhost|127\.0\.0\.1/.test(head)) err('локален адрес в <head>', f);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { err('невалиден JSON-LD', f); } }
}

const open = [...pages].filter(([, p]) => p.robots && !/noindex/.test(p.robots));
if (hidden) for (const [u] of open) err('страница без noindex', u);
else {
  const seen = { title: new Map(), desc: new Map() };
  for (const [u, p] of open) {
    if (!map.has(u)) err('индексируема, но извън картата', u);
    if (p.canonical !== u) err('canonical сочи другаде', `${u} → ${p.canonical || 'няма'}`);
    if (!p.title) err('без заглавие', u);
    if (!p.desc) err('без описание', u);
    for (const k of ['title', 'desc']) if (p[k]) { if (seen[k].has(p[k])) err(k === 'title' ? 'повторено заглавие' : 'повторено описание', `${u} = ${seen[k].get(p[k])}`); else seen[k].set(p[k], u); }
    for (const [l, to] of Object.entries(p.alt)) if (l !== 'x-default') {
      const q = pages.get(to);
      if (!q) err('hreflang към липсваща страница', `${u} → ${to}`);
      else if (/noindex/.test(q.robots)) err('hreflang към скрита страница', `${u} → ${to}`);
      else if (!Object.values(q.alt).includes(u)) err('hreflang без обратна връзка', `${u} → ${to}`);
    }
  }
  for (const u of map) { const p = pages.get(u); if (!p) err('в картата, но няма такава страница', u); else if (/noindex/.test(p.robots)) err('в картата, но е noindex', u); }
}
for (const [k, v] of found) console.log(`ГРЕШКА ${k}: ${v.length}\n` + v.slice(0, 4).map((x) => '   ' + x).join('\n'));
console.log(`${files.length} страници, индексируеми ${open.length}, скрити ${files.length - open.length}, в картата ${map.size}. ${found.size ? 'Има проблеми.' : 'Всичко е наред.'}`);
console.log('скрити: ' + [...pages].filter(([, p]) => /noindex/.test(p.robots)).map(([u]) => u.slice(site.length)).slice(0, 40).join(' '));
process.exit(found.size ? 1 : 0);
