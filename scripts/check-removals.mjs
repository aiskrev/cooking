// Проверка на премахнатите рецепти в сглобена версия: страниците (BG/EN), картата на сайта, емисиите и всички други файлове
// не бива да съдържат стария адрес. Пуска се само за рецепти, които са във включената версия, но липсват в новата.
// Употреба: node scripts/check-removals.mjs <папка> --slugs a,b,c
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || 'dist');
const i = process.argv.indexOf('--slugs');
const slugs = (i > 0 ? process.argv[i + 1] : '').split(',').map((s) => s.trim()).filter(Boolean);
if (!slugs.length) { console.log('Няма премахнати рецепти за проверка.'); process.exit(0); }
if (!fs.existsSync(dist)) { console.error(`Няма папка ${dist}`); process.exit(1); }

const problems = [];
const PAGE_DIRS = ['bg/recepti', 'recepti', 'en/recipes'];
for (const s of slugs) for (const d of PAGE_DIRS) if (fs.existsSync(path.join(dist, d, s))) problems.push(`Страницата ${d}/${s}/ още съществува.`);

const TEXT = /\.(html|xml|json|txt|rss|atom|webmanifest|js)$/i;
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'pagefind' && e.name !== '_astro') walk(p); } else if (TEXT.test(e.name)) files.push(p);
  }
})(dist);
const needles = slugs.flatMap((s) => [`/recepti/${s}/`, `/recepti/${s}"`, `/recipes/${s}/`, `/recipes/${s}"`, `/recepti/${s}<`, `/recipes/${s}<`].map((n) => [s, n]));
const hits = new Map();
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const [s, n] of needles) if (t.includes(n)) { (hits.get(s) ?? hits.set(s, new Set()).get(s)).add(path.relative(dist, f).replace(/\\/g, '/')); }
}
for (const [s, set] of hits) problems.push(`„${s}“ още се споменава в: ${[...set].slice(0, 6).join(', ')}${set.size > 6 ? ` и още ${set.size - 6}` : ''}.`);

// индексът за търсене е построен от страниците на тази версия; тук се проверява, че го има
if (!fs.existsSync(path.join(dist, 'pagefind', 'pagefind.js')) && !fs.existsSync(path.join(dist, 'pagefind'))) problems.push('Липсва индексът за търсене (pagefind).');

if (problems.length) { console.error('Премахнатите рецепти не са изчезнали напълно:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`Проверени ${slugs.length} премахнати рецепти в ${files.length} файла: няма следи.`);
