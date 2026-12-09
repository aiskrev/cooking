// Маха от сглобената версия суровите копия на оригиналите (етап на публикуването веднага след „сглобяване на сайта“).
// Употреба: node scripts/prune-raw-originals.mjs <dist> --content src/content/recipes
//
// Защо: Astro качва в dist/_astro всяка снимка, заредена през image() в content collection, и я изтрива само ако за нея
// има поне една трансформация (astro/dist/assets/build/generate.js, generateImagesForPath). Снимките на чернова рецепта
// нямат страница, следователно нямат трансформации, и оригиналът остава в dist без знак (V6-D-10).
//
// Какво прави: трие всеки файл в dist, който е байт по байт копие на оригинал от <content>/*/photos/ (SHA-256) – точно
// критерият, по който check-image-protection.mjs отхвърля версията. Производните със знак никога не съвпадат с оригинал.
// Ако някоя страница сочи към такъв файл (суров достъп до .src), той НЕ се трие: етапът пада и версията не се включва,
// защото това е грешка в шаблона, а не остатък.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const dist = args.find((a) => !a.startsWith('--'));
const opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const contentDir = opt('content') ?? 'src/content/recipes';
if (!dist || !fs.existsSync(dist)) { console.error('Употреба: node scripts/prune-raw-originals.mjs <dist> --content <папка с рецепти>'); process.exit(2); }
if (!fs.existsSync(contentDir)) { console.error(`Няма папка с оригинали: ${contentDir}`); process.exit(2); }

const IMG = /\.(webp|avif|jpe?g|png|gif)$/i;
const TEXT = /\.(html|xml|json|js|mjs|css|txt|webmanifest|svg|rss|atom)$/i;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
};
const rel = (p) => '/' + path.relative(dist, p).split(path.sep).join('/');

// Размер -> контролни суми на оригиналите (по размер се отсяват почти всички файлове, без да се хешират).
const bySize = new Map();
let originals = 0;
for (const slug of fs.readdirSync(contentDir)) {
  const pd = path.join(contentDir, slug, 'photos');
  if (!fs.existsSync(pd) || !fs.statSync(pd).isDirectory()) continue;
  for (const f of fs.readdirSync(pd)) {
    const p = path.join(pd, f);
    if (!fs.statSync(p).isFile()) continue;
    const size = fs.statSync(p).size;
    (bySize.get(size) ?? bySize.set(size, new Set()).get(size)).add(sha(fs.readFileSync(p)));
    originals++;
  }
}

const files = walk(dist);
const raw = files.filter((p) => IMG.test(p) && bySize.get(fs.statSync(p).size)?.has(sha(fs.readFileSync(p))));
if (!raw.length) { console.log(`Няма копия на оригинали в ${dist} (оригинали: ${originals}).`); process.exit(0); }

// Има ли препратка към някое от копията? Търси се по име на файла във всички текстови файлове.
const names = new Map(raw.map((p) => [path.basename(p), p]));
const referenced = new Map();
for (const f of files) {
  if (!TEXT.test(f)) continue;
  const t = fs.readFileSync(f, 'utf8');
  for (const [n, p] of names) if (t.includes(n)) (referenced.get(p) ?? referenced.set(p, []).get(p)).push(rel(f));
}

for (const p of raw) if (!referenced.has(p)) { fs.rmSync(p); console.log(`Махнато копие на оригинал (без препратка): ${rel(p)}`); }
if (referenced.size) {
  for (const [p, pages] of referenced) console.error(`✗ Към копие на оригинал има препратка – не е махнато: ${rel(p)} (${pages.slice(0, 3).join(', ')}${pages.length > 3 ? ' …' : ''})`);
  console.error(`ПРОВАЛ: ${referenced.size} копия на оригинали са в употреба; версията не бива да се включва.`);
  process.exit(1);
}
console.log(`Махнати копия на оригинали: ${raw.length} (оригинали: ${originals}).`);
