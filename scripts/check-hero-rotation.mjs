#!/usr/bin/env node
// Проверка на сглобената версия: списъкът със заглавни рецепти (/hero-recipes.json) срещу рецептите и файловете.
// Употреба: node scripts/check-hero-rotation.mjs [dist] [--content src/content/recipes] [--report файл.json]
// Пада (изход 1), когато: списъкът липсва или е невалиден; има повтарящ се идентификатор; има чернова/архивирана рецепта
// или рецепта без публикуван превод; липсва страница или оптимизирана снимка; сочи към оригинал; някоя рецепта, която
// отговаря на условията, липсва (или е два пъти); BG и EN страниците показват различни рецепти.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { FEATURED_VISIBLE } from '../src/lib/featured-rotation.ts';
import { validateManifest, orderIds, isSafePhotoName, HERO_ROTATION_ENABLED, HERO_MANIFEST_SCHEMA } from '../src/lib/hero-rotation.ts';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const dist = path.resolve(args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) ?? process.env.ASTRO_OUT_DIR ?? 'dist');
const contentDir = path.resolve(opt('--content', 'src/content/recipes'));
const reportFile = opt('--report');
const errors = [];
const fail = (m) => errors.push(m);

const fm = (file) => {
  if (!fs.existsSync(file)) return null;
  const t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = t.match(/^---\n([\s\S]*?)\n---/);
  return m ? YAML.parse(m[1]) : null;
};

// 1) Независимо преброяване на рецептите, които трябва да участват (същите правила като src/lib/hero-manifest.ts)
const audit = { total: 0, publishedBg: 0, publishedEn: 0, eligible: 0, excluded: 0, missingTranslation: 0, missingFinishedDishPhoto: 0, missingImageFile: 0, unsafeFileName: 0, missingTitle: 0, invalidUrl: 0, duplicateIds: 0, missingAssets: 0 };
const exclusions = [];
const expected = [];
const status = new Map();
for (const id of fs.readdirSync(contentDir).sort()) {
  const dir = path.join(contentDir, id);
  const bg = fm(path.join(dir, 'index.md'));
  if (!bg) continue;
  audit.total++;
  const pub = (bg.publication ?? 'published') === 'published';
  const en = fm(path.join(dir, 'index.en.md'));
  const enPub = pub && en?.translation?.status === 'published';
  status.set(id, { pub, enPub });
  if (!pub) continue;
  audit.publishedBg++;
  if (enPub) audit.publishedEn++;
  const file = bg.hero ?? bg.cover;
  let reason = null;
  if (!enPub) { reason = 'missing-translation'; audit.missingTranslation++; }
  else if (!String(bg.title ?? '').trim() || !String(en.title ?? '').trim()) { reason = 'missing-title'; audit.missingTitle++; }
  else if (!file) { reason = 'no-finished-dish-photo'; audit.missingFinishedDishPhoto++; }
  else if (!isSafePhotoName(file)) { reason = 'unsafe-file-name'; audit.unsafeFileName++; }
  else if (!fs.existsSync(path.join(dir, 'photos', file))) { reason = 'missing-image-file'; audit.missingImageFile++; }
  if (reason) exclusions.push({ id, reason });
  else expected.push(id);
}
audit.eligible = expected.length;
audit.excluded = exclusions.length;

// 2) Списъкът в сглобената версия
const manifestFile = path.join(dist, 'hero-recipes.json');
let manifest = null;
if (!fs.existsSync(manifestFile)) fail(`липсва ${manifestFile}`);
else {
  let raw;
  try { raw = JSON.parse(fs.readFileSync(manifestFile, 'utf8')); } catch (e) { fail(`hero-recipes.json не е валиден JSON: ${e.message}`); }
  if (raw) {
    const ids = (raw.recipes ?? []).map((r) => r?.id);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    audit.duplicateIds = dup.length;
    if (dup.length) fail(`повтарящи се идентификатори: ${[...new Set(dup)].join(', ')}`);
    const res = validateManifest(raw);
    if (!res.ok) fail(`списъкът е отхвърлен: ${res.reason}`);
    else {
      manifest = res.manifest;
      if (res.dropped) fail(`${res.dropped} записа не минават проверката (адрес/снимка/текст)`);
      if (raw.schemaVersion !== HERO_MANIFEST_SCHEMA) fail('непозната версия на формата');
      if (raw.count !== manifest.recipes.length) fail(`count=${raw.count}, а записите са ${manifest.recipes.length}`);
    }
  }
}

if (manifest && HERO_ROTATION_ENABLED) {
  const got = manifest.recipes.map((r) => r.id);
  const gotSet = new Set(got);
  const want = new Set(expected);
  for (const id of got) {
    const st = status.get(id);
    if (!st) fail(`${id}: няма такава рецепта`);
    else if (!st.pub) fail(`${id}: чернова/архивирана рецепта е в списъка`);
    else if (!st.enPub) fail(`${id}: преводът не е публикуван, а рецептата е в списъка`);
  }
  for (const id of want) if (!gotSet.has(id)) fail(`${id}: отговаря на условията, но липсва в списъка`);
  // Подредбата е постоянна (не зависи от реда на файловете)
  if (JSON.stringify(orderIds(got)) !== JSON.stringify(got)) fail('подредбата не съвпада с постоянната (orderIds)');
  // Страници и снимки – наистина в сглобената версия
  for (const r of manifest.recipes) {
    for (const loc of ['bg', 'en']) {
      const page = path.join(dist, r[loc].href, 'index.html');
      if (!fs.existsSync(page)) { audit.invalidUrl++; fail(`${r.id}: няма страница ${r[loc].href}`); }
    }
    for (const u of [...r.image.avif, ...r.image.webp]) {
      if (!fs.existsSync(path.join(dist, u))) { audit.missingAssets++; fail(`${r.id}: липсва снимката ${u}`); }
    }
  }
} else if (manifest && !HERO_ROTATION_ENABLED && manifest.recipes.length) fail('смяната е изключена, но списъкът не е празен');

// 3) Началните страници: BG и EN показват една и съща рецепта и сочат към нея
const heroOf = (file) => {
  if (!fs.existsSync(file)) { fail(`липсва ${file}`); return null; }
  const html = fs.readFileSync(file, 'utf8');
  const tag = html.match(/<a\b[^>]*data-hero-card[^>]*>/);
  if (!tag) return null;
  const attr = (n) => tag[0].match(new RegExp(`${n}="([^"]*)"`))?.[1];
  return { id: attr('data-recipe-id'), href: attr('href'), rotating: /data-hero-rotation/.test(tag[0]) };
};
const hb = heroOf(path.join(dist, 'bg', 'index.html'));
const he = heroOf(path.join(dist, 'en', 'index.html'));
if (expected.length && (!hb || !he)) fail('началната страница няма заглавна рецепта');
if (hb && he) {
  if (hb.id !== he.id) fail(`BG (${hb.id}) и EN (${he.id}) показват различни рецепти`);
  if (hb.href !== `/bg/recepti/${hb.id}/`) fail(`BG: връзката ${hb.href} не е към ${hb.id}`);
  if (he.href !== `/en/recipes/${he.id}/`) fail(`EN: връзката ${he.href} не е към ${he.id}`);
  if (manifest && HERO_ROTATION_ENABLED && !manifest.recipes.some((r) => r.id === hb.id)) fail(`статичната рецепта ${hb.id} не е в списъка`);
}

// 4) Плочките „Разгледайте по вид ястие“: BG и EN показват едни и същи рецепти, всяка е от вида си и връзката е към нея.
//    Вид без нито една преведена рецепта не е в списъка: плочката му е само на български (src/i18n/policy.json го разрешава).
const tilesOf = (loc, prefix) => {
  const file = path.join(dist, loc, 'index.html');
  if (!fs.existsSync(file)) return [];
  return [...fs.readFileSync(file, 'utf8').matchAll(/<li class="cat-tile"[^>]*data-type="([^"]*)"[^>]*data-recipe-id="([^"]*)"[^>]*>\s*<a class="cat-recipe"[^>]*href="([^"]*)"/g)].map(([, type, id, link]) => {
    if (link !== `${prefix}${id}/`) fail(`${loc}: плочката „${type}“ сочи към ${link}, а не към ${id}`);
    if (manifest.recipes.some((r) => r.type === type) && manifest.recipes.find((r) => r.id === id)?.type !== type) fail(`${loc}: ${id} не е от вида „${type}“`);
    return `${type}:${id}`;
  }).sort();
};
if (manifest && HERO_ROTATION_ENABLED) {
  const tb = tilesOf('bg', '/bg/recepti/'), te = tilesOf('en', '/en/recipes/'), types = new Set(manifest.recipes.map((r) => r.type));
  const shared = (tiles) => tiles.filter((x) => types.has(x.slice(0, x.lastIndexOf(':')))).join(' ');
  if (shared(tb) !== shared(te)) fail(`плочките по вид ястие се различават на двата езика: ${shared(tb)} | ${shared(te)}`);
  if (types.has(undefined)) fail('има рецепти без вид ястие в списъка');
  for (const type of types) if (!tb.some((x) => x.startsWith(`${type}:`))) fail(`няма плочка за вида „${type}“`);
}

// 5) „Подбрани рецепти“: един и същ ред на двата езика, без повторения, всички са в списъка (оттам идват снимката и връзката)
//    и шестте карти в HTML-а са от него.
if (manifest && HERO_ROTATION_ENABLED) {
  const inManifest = new Set(manifest.recipes.map((r) => r.id));
  const [fb, fe] = ['bg', 'en'].map((loc) => {
    let data;
    try { data = JSON.parse(fs.readFileSync(path.join(dist, loc, 'featured.json'), 'utf8')); } catch (e) { fail(`${loc}/featured.json: ${e.message}`); return []; }
    const ids = data.rows.map((r) => r[0]);
    if (new Set(ids).size !== ids.length) fail(`${loc}/featured.json: повтарящи се рецепти`);
    for (const r of data.rows) if (!inManifest.has(r[0]) || !r[1] || !r[2] || !data.labels[r[3]]) fail(`${loc}/featured.json: непълен запис за ${r[0]}`);
    const file = path.join(dist, loc, 'index.html'), html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const list = html.match(/<ul[^>]*data-featured-rotation[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? '';
    const cards = [...list.matchAll(/<li[^>]*data-recipe-id="([^"]*)"/g)].map((m) => m[1]);
    if (cards.length !== Math.min(FEATURED_VISIBLE, ids.length)) fail(`${loc}: ${cards.length} карти в „Подбрани рецепти“`);
    for (const id of cards) if (!ids.includes(id)) fail(`${loc}: ${id} е в „Подбрани рецепти“, но не е в featured.json`);
    return ids;
  });
  if (fb.join() !== fe.join()) fail('„Подбрани рецепти“ се различават на двата езика');
  audit.featured = fb.length;
}

// 6) „Коледна трапеза“ на началната: рецептите на двете плочки са в списъка, редът е еднакъв на двата езика и има карта в HTML-а.
if (manifest && HERO_ROTATION_ENABLED) {
  const inManifest = new Set(manifest.recipes.map((r) => r.id));
  const [xb, xe] = ['bg', 'en'].map((loc) => {
    let data;
    try { data = JSON.parse(fs.readFileSync(path.join(dist, loc, 'christmas-tables.json'), 'utf8')); } catch (e) { fail(`${loc}/christmas-tables.json: ${e.message}`); return ''; }
    const file = path.join(dist, loc, 'index.html'), html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    return Object.entries(data).map(([key, rows]) => {
      for (const [id, text] of rows) if (!inManifest.has(id) || !text) fail(`${loc}/christmas-tables.json: непълен запис за ${id}`);
      if (rows.length && !new RegExp(`data-xmas-tile="${key}"`).test(html)) fail(`${loc}: липсва коледната плочка „${key}“`);
      return `${key}:${rows.map((r) => r[0]).join()}`;
    }).join('|');
  });
  if (xb !== xe) fail('коледните плочки се различават на двата езика');
}

// 7) Плочките в „Категории“: рецептите в списъка са публикувани и снимките им са в тази версия.
if (manifest && HERO_ROTATION_ENABLED) for (const loc of ['bg', 'en']) {
  let data;
  try { data = JSON.parse(fs.readFileSync(path.join(dist, loc, 'category-tiles.json'), 'utf8')); } catch (e) { fail(`${loc}/category-tiles.json: ${e.message}`); continue; }
  for (const { id, image } of Object.values(data).flat()) {
    if (!status.get(id)?.[loc === 'en' ? 'enPub' : 'pub']) fail(`${loc}/category-tiles.json: ${id} не е публикувана`);
    for (const u of [...image.avif, ...image.webp]) if (!fs.existsSync(path.join(dist, u))) fail(`${loc}/category-tiles.json: липсва ${u}`);
  }
}

const bytes = fs.existsSync(manifestFile) ? fs.statSync(manifestFile).size : 0;
const summary = { ...audit, manifestBytes: bytes, manifestCount: manifest?.recipes.length ?? 0, exclusions };
if (reportFile) fs.writeFileSync(reportFile, JSON.stringify(summary, null, 2));
console.log(`Заглавни рецепти: ${summary.manifestCount} в списъка (${(bytes / 1024).toFixed(1)} KB), подходящи ${audit.eligible} от ${audit.publishedBg} публикувани; изключени ${audit.excluded}` +
  (exclusions.length ? ` (${exclusions.map((x) => `${x.id}: ${x.reason}`).join('; ')})` : ''));
if (errors.length) {
  console.error(`Грешки (${errors.length}):\n- ` + errors.slice(0, 50).join('\n- '));
  process.exit(1);
}
console.log('Заглавни рецепти: OK');
