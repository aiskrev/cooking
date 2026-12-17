// Малък набор истински рецепти за пробно публикуване: по две с най-малко снимки от всяка категория.
// „Гарнитури“ остава без преводи, за да минава и случаят „категория само на български“ (AUD-ADM-01).
// Употреба: node tools/ci/mini-content.mjs <папка с рецепти> <изход>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const YAML = createRequire(path.join(process.cwd(), 'package.json'))('yaml');

const [from, to] = process.argv.slice(2);
const PER_CATEGORY = 2, BG_ONLY = 'Гарнитури';
const front = (f) => YAML.parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const groups = new Map();
fs.mkdirSync(to, { recursive: true });
for (const e of fs.readdirSync(from, { withFileTypes: true })) {
  const p = path.join(from, e.name);
  if (e.isFile()) { fs.copyFileSync(p, path.join(to, e.name)); continue; } // _cuisines.json, _categories.json и др.
  if (!fs.existsSync(path.join(p, 'index.md')) || !fs.existsSync(path.join(p, 'index.en.md'))) continue;
  const d = front(path.join(p, 'index.md'));
  if ((d.publication ?? 'published') !== 'published' || !d.cover) continue;
  const photos = fs.readdirSync(path.join(p, 'photos')).length;
  groups.set(d.category, [...(groups.get(d.category) ?? []), { slug: e.name, photos }]);
}
let n = 0;
for (const [category, list] of groups) {
  for (const { slug } of list.sort((a, b) => a.photos - b.photos || a.slug.localeCompare(b.slug)).slice(0, PER_CATEGORY)) {
    fs.cpSync(path.join(from, slug), path.join(to, slug), { recursive: true });
    if (category === BG_ONLY) fs.rmSync(path.join(to, slug, 'index.en.md'));
    n++;
  }
}
if (groups.size < 2 || !groups.has(BG_ONLY)) throw new Error('Неочаквани категории: ' + [...groups.keys()].join(', '));
console.log(`Пробен набор: ${n} рецепти от ${groups.size} категории.`);
