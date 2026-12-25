// Прави вградения каталог от експорта: всички текстове + снимките на няколко рецепти за първо отваряне без интернет.
// Употреба: node scripts/bundle-catalog.mjs <папка с /mobile/v1> <адрес на сайта> [id,id,…]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [src, base, list] = process.argv.slice(2);
const assets = path.resolve(import.meta.dirname, '../assets');
const sample = (list ?? 'banitsa-sas-sirene,tikvenik').split(',');
const read = (url) => fs.readFileSync(path.join(src, url.replace('/mobile/v1/', '')), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8'));
const pack = { manifest, indexes: {}, details: {} };
const images = new Set();
for (const [l, x] of Object.entries(manifest.locales)) {
  const body = read(x.index.url);
  if (crypto.createHash('sha256').update(body).digest('hex') !== x.index.sha256) throw new Error(`Грешен отпечатък: ${l}`);
  pack.indexes[l] = JSON.parse(body);
  pack.details[l] = {};
  for (const r of pack.indexes[l].recipes) {
    const d = read(r.detail.url);
    if (crypto.createHash('sha256').update(d).digest('hex') !== r.detail.sha256) throw new Error(`Грешен отпечатък: ${r.id}`);
    pack.details[l][r.id] = d;
    if (!sample.includes(r.id)) continue;
    if (r.image) images.add(r.image[0]);
    for (const p of JSON.parse(d).photos) images.add((p.src.find(([w]) => w >= 800) ?? p.src.at(-1))[1]);
  }
}
// Каталогът трябва да съдържа точно публикуваното на живия сайт: остаряло копие на рецептите спира тук.
const text = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.text(); };
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const pages = (await Promise.all(locs(await text(`${base}/sitemap-index.xml`)).map(text))).flatMap(locs).map((u) => new URL(u).pathname);
const live = new Set(pages.filter((p) => /^\/(bg\/recepti|en\/recipes)\/[a-z0-9-]+\/$/.test(p)));
const mine = new Set(Object.values(pack.indexes).flatMap((x) => x.recipes.map((r) => new URL(r.url, base).pathname)));
const missing = [...live].filter((p) => !mine.has(p)), extra = [...mine].filter((p) => !live.has(p));
console.log(`Жив сайт: ${live.size} страници с рецепти; в каталога: ${mine.size}; липсват ${missing.length}, излишни ${extra.length}`);
if (missing.length || extra.length) {
  console.error([...missing.slice(0, 5).map((p) => `липсва ${p}`), ...extra.slice(0, 5).map((p) => `излишна ${p}`)].join('\n'));
  if (process.env.ALLOW_DIFF !== '1') throw new Error('Каталогът не съвпада с живия сайт. Изнеси го наново от текущите рецепти (ALLOW_DIFF=1 само за проби).');
}
for (const id of sample) if (!pack.details.bg[id] || !pack.details.en[id]) throw new Error(`Рецептата ${id} не е публикувана на двата езика.`);
fs.mkdirSync(path.join(assets, 'catalog'), { recursive: true });
fs.rmSync(path.join(assets, 'offline'), { recursive: true, force: true });
fs.mkdirSync(path.join(assets, 'offline'));
let bytes = 0; const names = [];
for (const u of images) {
  const r = await fetch(base + u);
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.subarray(8, 12).toString() !== 'WEBP') throw new Error(`Не е WebP: ${u}`);
  const n = path.basename(u); bytes += b.length; names.push(n);
  // Име без главни букви и знаци, които Android не приема в ресурсите
  fs.writeFileSync(path.join(assets, 'offline', `${crypto.createHash('sha1').update(n).digest('hex').slice(0, 16)}.webp`), b);
}
fs.writeFileSync(path.join(assets, 'catalog/catalog.pack'), JSON.stringify(pack));
fs.writeFileSync(path.join(assets, 'catalog/version.json'), JSON.stringify({ releaseId: manifest.releaseId, generatedAt: manifest.generatedAt, offlineIds: sample }));
fs.writeFileSync(path.resolve(assets, '../src/data/bundled-images.ts'), `// ГЕНЕРИРАН ФАЙЛ (scripts/bundle-catalog.mjs): снимките, които идват с приложението.\nexport const bundledImages: Record<string, number> = {\n${names.map((n) => `  '${n}': require('../../assets/offline/${crypto.createHash('sha1').update(n).digest('hex').slice(0, 16)}.webp'),`).join('\n')}\n};\n`);
console.log(`Каталог ${manifest.releaseId}: ${(fs.statSync(path.join(assets, 'catalog/catalog.pack')).size / 1e6).toFixed(1)} MB текст; ${names.length} снимки, ${(bytes / 1e6).toFixed(1)} MB; офлайн: ${sample.join(', ')}`);
