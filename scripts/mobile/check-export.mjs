// Сравнява мобилния каталог с изходните рецепти: същите идентификатори, стъпки, снимки, порции и времена; без чернови и лични полета.
// Употреба: node scripts/mobile/check-export.mjs <папка /mobile/v1> <src/content/recipes> [--dist <dist>] [--csv <файл>] [--json <файл>]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'yaml';
const [dir, content] = process.argv.slice(2);
const opt = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : null; };
const dist = opt('dist');
const errors = []; const err = (m) => errors.push(m);
const front = (f) => (fs.existsSync(f) ? parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]) : null);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const read = (ref) => { const s = fs.readFileSync(path.join(dir, ref.url.replace('/mobile/v1/', '')), 'utf8'); if (sha(s) !== ref.sha256 || Buffer.byteLength(s) !== ref.bytes) err(`отпечатък или размер: ${ref.url}`); return JSON.parse(s); };

const src = new Map();
for (const id of fs.readdirSync(content)) { const bg = front(path.join(content, id, 'index.md')); if (bg) src.set(id, { bg, en: front(path.join(content, id, 'index.en.md')) }); }
const expected = { bg: new Set(), en: new Set() };
for (const [id, { bg, en }] of src) if ((bg.publication ?? 'published') === 'published') { expected.bg.add(id); if (en?.translation?.status === 'published') expected.en.add(id); }

const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const BANNED = /"sourceHash"|"provenance"|"publication"|"status"|"reviewed"|translator|src\/content|[A-Z]:\\|\/photos\/|<script|"wm"/;
const rows = [['language', 'id', 'steps_source', 'steps_app', 'photos_source', 'photos_app', 'published', 'result']];
const images = new Set(); const stepsOf = {};
for (const l of ['bg', 'en']) {
  const index = read(manifest.locales[l].index);
  const ids = new Set(index.recipes.map((r) => r.id));
  for (const id of expected[l]) if (!ids.has(id)) err(`${l}: липсва ${id}`);
  for (const id of ids) if (!expected[l].has(id)) err(`${l}: излишна ${id}`);
  if (ids.size !== index.recipes.length || ids.size !== manifest.locales[l].count) err(`${l}: бройка`);
  for (const r of index.recipes) {
    const before = errors.length;
    const d = read(r.detail); const s = src.get(r.id)[l]; const bg = src.get(r.id).bg;
    const w = `${l}/${r.id}`;
    const m = JSON.stringify(d).match(BANNED); if (m) err(`${w}: непозволено поле ${m[0]}`);
    const pdir = path.join(content, r.id, 'photos');
    const files = (fs.existsSync(pdir) ? fs.readdirSync(pdir) : []).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const order = (f) => bg.photos?.[f]?.order ?? Number.MAX_SAFE_INTEGER; files.sort((a, b) => order(a) - order(b));
    const base = (f) => f.replace(/\.[^.]+$/, '');
    if (d.photos.length !== files.length) err(`${w}: снимки ${d.photos.length} вместо ${files.length}`);
    // Astro пази началото на името на файла в адреса: така се хваща и разместен кадър.
    const same = (i, f) => { const got = path.basename(d.photos[i]?.src[0][1] ?? ''); return got.startsWith(base(f).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 12)); };
    files.forEach((f, i) => { if (/^[A-Za-z0-9._-]+$/.test(f) && !same(i, f)) err(`${w}: ред на снимка ${i + 1} (${f} → ${d.photos[i]?.src[0][1]})`); });
    if (bg.cover && files[d.cover] !== bg.cover) err(`${w}: заглавна снимка`);
    if (d.steps.length !== s.steps.length || r.steps !== s.steps.length) err(`${w}: брой стъпки`);
    s.steps.forEach((x, i) => { const y = d.steps[i]; if (!y || y.n !== i + 1 || y.text !== x.text || (y.title ?? null) !== (x.title ?? null) || (y.minutes ?? null) !== (x.time ?? null) || (x.photo ? files[y.photo] !== x.photo : y.photo !== undefined)) err(`${w}: стъпка ${i + 1}`); });
    if (d.title !== s.title || d.servings !== s.servings || d.time.prep !== s.prepTime || d.time.cook !== s.cookTime || d.time.rest !== (s.restTime ?? 0)) err(`${w}: основни данни`);
    const flat = (g) => g.flatMap((x) => x.items); const a = flat(s.ingredients), b = flat(d.ingredients);
    if (a.length !== b.length || a.some((x, i) => (typeof x === 'string' ? x !== b[i].n : x.name !== b[i].n || (x.amount ?? null) !== (b[i].a ?? null) || (x.unit ?? null) !== (b[i].u ?? null)))) err(`${w}: продукти`);
    for (const p of d.photos) for (const [, u] of p.src) images.add(u); if (r.image) images.add(r.image[0]);
    (stepsOf[r.id] ??= {})[l] = d;
    rows.push([l, r.id, s.steps.length, d.steps.length, files.length, d.photos.length, 'yes', errors.length === before ? 'PASS' : 'FAIL']);
  }
}
for (const [id, x] of Object.entries(stepsOf)) if (x.bg && x.en) {
  if (x.bg.steps.length !== x.en.steps.length || x.bg.steps.some((s, i) => s.photo !== x.en.steps[i].photo || s.minutes !== x.en.steps[i].minutes)) err(`${id}: стъпките на двата езика се различават`);
  if (JSON.stringify(x.bg.photos.map((p) => p.src)) !== JSON.stringify(x.en.photos.map((p) => p.src))) err(`${id}: снимките на двата езика се различават`);
  const k = (d) => JSON.stringify(d.ingredients.map((g) => g.items.map((i) => i.k))); if (k(x.bg) !== k(x.en)) err(`${id}: ключове на продуктите`);
}
if (dist) for (const u of images) if (!fs.existsSync(path.join(dist, u))) err(`липсва в dist: ${u}`);
if (opt('csv')) fs.writeFileSync(opt('csv'), rows.map((r) => r.join(',')).join('\n') + '\n');
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ checked: rows.length - 1, images: images.size, errors }));
if (opt('images')) fs.writeFileSync(opt('images'), [...images].join('\n'));
console.log(`Мобилен каталог: bg ${expected.bg.size}, en ${expected.en.size}; снимки ${images.size}${dist ? ' (всички са в dist)' : ''}; грешки ${errors.length}`);
for (const e of errors.slice(0, 25)) console.error(`✗ ${e}`);
process.exit(errors.length ? 1 : 0);
