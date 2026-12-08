// Проверка на страницата „Категории и етикети“ в сглобената версия (dist/): секции, индекс за откриване, броеве, връзки, снимки, етикети.
//   node scripts/check-discovery.mjs [dist]
// Не сравнява с въведени ръчно числа: всички броеве се смятат от самата сглобена версия.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || 'dist');
const repo = process.cwd();
let errors = 0, checked = 0;
const err = (m) => { errors++; if (errors <= 60) console.error('ГРЕШКА  ' + m); };
const ok = (c, m) => { checked++; if (!c) err(m); };
const read = (rel) => { const f = path.join(dist, rel); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
const dirs = (rel) => { const d = path.join(dist, rel); return fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []; };
const exists = (rel) => fs.existsSync(path.join(dist, rel));

const LOC = { bg: { cat: 'kategorii', rec: 'recepti', tag: 'etiketi' }, en: { cat: 'categories', rec: 'recipes', tag: 'tags' } };
const SECTIONS = ['dh-title', 'tarsene', 'dc-title', 'vid-yastie', 'dk-title', 'di-title', 'ds2-title', 'de-title', 'filtri', 'etiketi-ukazatel'];
const idsByLocale = {};

for (const [loc, r] of Object.entries(LOC)) {
  const html = read(`${loc}/${r.cat}/index.html`);
  const json = read(`${loc}/discovery.json`);
  ok(html, `${loc}: липсва страницата на категориите`); ok(json, `${loc}: липсва индексът discovery.json`);
  if (!html || !json) continue;
  const d = JSON.parse(json);

  // секции в точния логически ред; един h1
  ok((html.match(/<h1[\s>]/g) || []).length === 1, `${loc}: очаква се точно един h1`);
  const order = SECTIONS.map((s) => html.indexOf(`id="${s}"`));
  ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), `${loc}: секциите не са в изискания ред`);
  ok(/rel="canonical" href="[^"?#]+"/.test(html), `${loc}: canonical липсва или има параметри`);
  ok(/hreflang="bg"/.test(html) && /hreflang="en"/.test(html), `${loc}: липсват hreflang`);
  ok(/"@type":"CollectionPage"/.test(html) && /"@type":"BreadcrumbList"/.test(html), `${loc}: липсва структурирана информация`);
  ok(/<meta name="robots" content="[^"]*(?<!no)index/.test(html) || /<meta name="robots" content="noindex/.test(html), `${loc}: robots`);
  const hero = /<section class="dhero"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  ok(/fetchpriority="high"/.test(hero) && /loading="eager"/.test(hero), `${loc}: главната снимка няма висок приоритет/eager`);
  ok(!/loading="lazy"/.test(hero), `${loc}: главната снимка не бива да е lazy`);

  // индекс: идентификатори, адреси, снимки
  const ids = d.recipes.map((x) => x.i);
  ok(new Set(ids).size === ids.length, `${loc}: повтарящи се идентификатори в индекса`);
  idsByLocale[loc] = ids.slice().sort();
  const recipeDirs = dirs(`${loc}/${r.rec}`);
  ok(ids.length === recipeDirs.length, `${loc}: рецепти в индекса (${ids.length}) ≠ страници с рецепти (${recipeDirs.length})`);
  for (const x of d.recipes) {
    ok(exists(x.u.replace(/^\//, '') + 'index.html'), `${loc}: страницата на „${x.i}“ липсва (${x.u})`);
    if (x.im) ok(exists(x.im[0].replace(/^\//, '')), `${loc}: миниатюрата на „${x.i}“ липсва (${x.im[0]})`);
  }
  // фасети: без празни, с точен брой
  for (const [k, opts] of Object.entries(d.facets)) for (const o of opts) {
    const n = d.recipes.filter((x) => x.f[k].includes(o.id)).length;
    ok(o.count > 0 && n === o.count, `${loc}: фасет ${k}:${o.id} – записан ${o.count}, изчислен ${n}`);
  }
  // категории: същият брой като на страницата на категорията; картите водят към съществуващи страници
  for (const c of d.categories) {
    const ch = read(`${loc}/${r.cat}/${c.s}/index.html`);
    ok(ch, `${loc}: липсва страницата на категория „${c.n}“`);
    if (ch) ok((ch.match(/<article class="card"/g) || []).length === c.c, `${loc}: брой в категория „${c.n}“ ≠ страницата`);
  }
  for (const m of html.matchAll(/<a class="dcard[^"]*" href="([^"]+)"/g)) {
    const h = m[1]; if (!h.startsWith('/') ) continue; const p = h.split('#')[0].split('?')[0];
    ok(exists(p.replace(/^\//, '') + 'index.html'), `${loc}: картата води към несъществуваща страница ${h}`);
  }
  // указател на етикетите: всеки етикет е връзка в HTML и има своя страница
  const tagDirs = dirs(`${loc}/${r.tag}`);
  ok(d.tags.length === tagDirs.length, `${loc}: етикети в индекса (${d.tags.length}) ≠ страници на етикети (${tagDirs.length})`);
  for (const tg of d.tags) {
    ok(html.includes(`href="/${loc}/${r.tag}/${tg.s}/"`), `${loc}: етикетът „${tg.n}“ не е връзка в указателя`);
    ok(exists(`${loc}/${r.tag}/${tg.s}/index.html`), `${loc}: липсва страница на етикет „${tg.n}“`);
  }
  // псевдоними: всяка група трябва да има поне една рецепта (иначе е безполезна или невярна)
  const blob = d.recipes.map((x) => ` ${[x.n, ...x.k, ...x.t, x.c].join(' ').toLocaleLowerCase(loc === 'bg' ? 'bg' : 'en')} `).join('\n');
  for (const g of d.aliases) ok(g.some((w) => blob.includes(` ${w.toLocaleLowerCase()}`)), `${loc}: група псевдоними без нито едно съвпадение: ${g.join('/')}`);
}
ok(JSON.stringify(idsByLocale.bg) === JSON.stringify(idsByLocale.en), 'идентификаторите на рецептите в bg и en не съвпадат');

// ръчно съпоставените кухни трябва да сочат към реални рецепти (иначе съпоставянето е остаряло)
const map = JSON.parse(fs.readFileSync(path.join(repo, 'src/lib/discovery-map.json'), 'utf8'));
const regFile = path.join(repo, 'src/content/recipes/_cuisines.json');
if (fs.existsSync(regFile)) {
  const reg = JSON.parse(fs.readFileSync(regFile, 'utf8'));
  const ids = new Set(reg.cuisines.map((c) => c.id));
  for (const [slug, list] of Object.entries(reg.assignments ?? {})) {
    ok(fs.existsSync(path.join(repo, 'src/content/recipes', slug, 'index.md')), `регистър на кухните: няма рецепта „${slug}“`);
    for (const id of list) ok(ids.has(id), `регистър на кухните: „${slug}“ сочи към непозната кухня „${id}“`);
  }
}
for (const [c, list] of Object.entries(map.cuisines)) for (const id of list) ok(fs.existsSync(path.join(repo, 'src/content/recipes', id, 'index.md')), `съпоставяне на кухня „${c}“: няма рецепта „${id}“`);

// достъпност на разметката: без вложени интерактивни елементи в картите
for (const loc of Object.keys(LOC)) {
  const html = read(`${loc}/${LOC[loc].cat}/index.html`) ?? '';
  ok(!/<a class="dcard[^>]*>(?:(?!<\/a>)[\s\S])*<(button|a)\b/.test(html), `${loc}: вложен интерактивен елемент в карта`);
  ok(/<dialog[^>]*aria-labelledby=/.test(html), `${loc}: диалогът няма име`);
}
console.log(`Проверки: ${checked}; грешки: ${errors}.`);
process.exit(errors ? 1 : 0);
