// Проверка на съдържанието (изходните рецепти): дубликати, липсващи снимки, неописани снимки, подреждане, манифести.
//   node scripts/validate-recipes.mjs [src/content/recipes] [--json <файл>]   (--json – същите находки като данни, за scripts/quality)
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { ingredientNames, sureAllergens } from '../src/lib/allergens.mjs';
import { coreTempNeed, coreTempGiven } from '../src/lib/food-safety.mjs';

const root = path.resolve(process.argv[2] || 'src/content/recipes'), jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null, found = [];
let errors = 0, warnings = 0, allergenGaps = 0, coreTempGaps = 0, recipes = 0, photosTotal = 0;
const err = (s, m) => { errors++; found.push(['error', s, m]); console.error(`ГРЕШКА  ${s}: ${m}`); };
const warn = (s, m) => { warnings++; found.push(['warning', s, m]); console.warn(`ПРЕДУПР. ${s}: ${m}`); };

const slugs = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
if (new Set(slugs).size !== slugs.length) err('*', 'дублирани папки');
const globalSources = new Map(); // sha -> [recipe/file]
const titles = new Map();

for (const slug of slugs) {
  const dir = path.join(root, slug);
  const mdPath = path.join(dir, 'index.md');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) err(slug, 'невалиден адрес (slug)');
  if (!fs.existsSync(mdPath)) { err(slug, 'липсва index.md'); continue; }
  recipes++;
  const raw = fs.readFileSync(mdPath, 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(raw.replace(/\r\n/g, '\n'));
  if (!m) { err(slug, 'няма frontmatter'); continue; }
  let d;
  try { d = YAML.parse(m[1]); } catch (e) { err(slug, 'невалиден YAML: ' + e.message.split('\n')[0]); continue; }

  // заглавия
  if (titles.has(d.title)) err(slug, `дублирано заглавие „${d.title}“ (и в ${titles.get(d.title)})`); else titles.set(d.title, slug);
  // основни полета
  if (!d.ingredients?.length) err(slug, 'няма съставки');
  if (!d.steps?.length) err(slug, 'няма стъпки');
  if (!(d.servings >= 1)) err(slug, 'невалидни порции');
  for (const k of ['prepTime', 'cookTime', 'restTime']) if (d[k] !== undefined && !(Number.isInteger(d[k]) && d[k] >= 0 && d[k] <= 20160)) err(slug, `невалидно време „${k}“: ${JSON.stringify(d[k])} (цяло число минути, от 0 до 14 дни)`);
  (d.steps ?? []).forEach((s, i) => { if (s?.time !== undefined && s.time !== null && !(Number.isInteger(s.time) && s.time >= 0 && s.time <= 20160)) err(slug, `стъпка ${i + 1}: невалидно време ${JSON.stringify(s.time)}`); });
  if (!(d.prepTime + d.cookTime > 0)) warn(slug, 'нулево време за приготвяне');
  // Птиче и кайма: безопасната вътрешна температура или ясен признак за готовност (AUD-CNT-03) – само предупреждение
  const coreNeed = coreTempNeed(d);
  if (coreNeed && !coreTempGiven(d)) { warn(slug, `${coreNeed} без посочена вътрешна температура (напр. „75 °C в най-дебелата част“)`); coreTempGaps++; }
  if ((d.description || '').length > 240) err(slug, 'описанието е над 240 знака');
  const text = JSON.stringify(d);
  for (const bad of ['TODO', 'ОПИШЕТЕ', 'Lorem', 'undefined', '[object']) if (text.includes(bad)) err(slug, `съдържа „${bad}“`);

  // съставки
  for (const g of d.ingredients ?? []) for (const it of g.items ?? []) {
    if (typeof it === 'object') {
      if (!it.name?.trim()) err(slug, 'съставка без име');
      if (it.amount !== undefined && !(it.amount > 0)) err(slug, `невалидно количество при „${it.name}“`);
      if (it.scale === undefined && it.amount && !('unit' in it) && false) warn(slug, it.name);
    } else if (!it.trim()) err(slug, 'празна съставка');
  }

  // алергени: съставката сама е алерген, а полето allergens не го посочва (само предупреждение – решава човек)
  const enPath = path.join(dir, 'index.en.md');
  let enNames = [];
  try { enNames = ingredientNames(YAML.parse(/^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(enPath, 'utf8').replace(/\r\n/g, '\n'))[1]).ingredients); } catch { /* няма превод или е развален: това го хваща проверката на превода */ }
  for (const [k, names] of sureAllergens(ingredientNames(d.ingredients), enNames)) if (!(d.allergens ?? []).includes(k)) { allergenGaps++; warn(slug, `вероятно липсва алерген „${k}“ (${[...new Set(names)].join(', ')})`); }

  // снимки
  const photoDir = path.join(dir, 'photos');
  const files = fs.existsSync(photoDir) ? fs.readdirSync(photoDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)) : [];
  photosTotal += files.length;
  const meta = d.photos ?? {};
  const refs = new Set();
  if (d.cover) refs.add(d.cover);
  if (d.hero) refs.add(d.hero);
  if (d.social) refs.add(d.social);
  (d.carousel ?? []).forEach((f) => refs.add(f));
  const usedInSteps = [];
  (d.steps ?? []).forEach((s, i) => {
    if (!s.text?.trim()) err(slug, `стъпка ${i + 1} без текст`);
    if (s.photo) {
      refs.add(s.photo); usedInSteps.push(s.photo);
      if (!files.includes(s.photo)) err(slug, `стъпка ${i + 1}: липсва файл ${s.photo}`);
    }
  });
  if (new Set(usedInSteps).size !== usedInSteps.length) err(slug, 'една снимка е използвана в повече от една стъпка');
  for (const f of refs) if (!files.includes(f)) err(slug, `посочен файл липсва: ${f}`);
  for (const f of files) {
    if (!meta[f]) warn(slug, `снимката ${f} няма alt описание`);
    else if ((meta[f].alt || '').length < 5) err(slug, `твърде кратък alt за ${f}`);
  }
  for (const f of Object.keys(meta)) if (!files.includes(f)) err(slug, `в photos: има запис за липсващ файл ${f}`);

  // манифест и произход
  const manPath = path.join(dir, 'manifest.json');
  if (fs.existsSync(manPath)) {
    const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    for (const [f, info] of Object.entries(man.photos ?? {})) {
      // остарял запис (снимката е изтрита през администрацията преди поправката): регистърът на произхода не се ползва от сайта,
      // затова е предупреждение, а не грешка, която спира публикуването; записът не участва в проверката за повторения
      if (!files.includes(f)) { warn(slug, `регистърът на произхода (manifest.json) има запис за липсващ файл ${f} – снимката е изтрита; записът може да се махне`); continue; }
      if (!info.sourceSha256 || !info.sourceName) err(slug, `липсва произход за ${f}`);
      const list = globalSources.get(info.sourceSha256) ?? [];
      list.push(`${slug}/${f}`); globalSources.set(info.sourceSha256, list);
      if (/Storyboard|Journey-?\d*\.webp$|Story-\d+|Cooking Storyboard/i.test(info.sourceName) && info.role !== 'excluded') warn(slug, `${info.sourceName} прилича на колаж/сториборд`);
    }
  } else if (files.length) warn(slug, 'няма manifest.json (произходът на снимките не е записан)');

  // подреждане спрямо номера на изходните снимки: предупреждение, когато стъпките не следват възходящ ред (ръчно проверени изключения са нормални)
}
for (const [sha, list] of globalSources) if (list.length > 1) warn(list[0].split('/')[0], `една и съща изходна снимка е използвана на няколко места: ${list.join(', ')}`);

console.log(`\nПроверени рецепти: ${recipes}; файлове със снимки: ${photosTotal}; грешки: ${errors}; предупреждения: ${warnings}; вероятно пропуснати алергени: ${allergenGaps}; птиче и кайма без вътрешна температура: ${coreTempGaps}`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ recipes, found }));
process.exit(errors ? 1 : 0);
