// Рецептите във вида, в който ги чака src/lib/swap/rules.ts – за тестовете и за отчета за покритието. Чете файловете, без Astro.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const YAML = createRequire('/app/package.json')('yaml');
export const DIR = ['/c/recipes', 'src/content/recipes'].find((d) => fs.existsSync(d));
const front = (f) => (fs.existsSync(f) ? YAML.parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]) : null);
export const read = (id, l = 'bg') => front(path.join(DIR, id, l === 'bg' ? 'index.md' : 'index.en.md'));
export const ids = () => fs.readdirSync(DIR).filter((s) => fs.existsSync(path.join(DIR, s, 'index.md'))).sort();
export const swaps = () => JSON.parse(fs.readFileSync(new URL('../../src/lib/swap/swaps.json', import.meta.url), 'utf8'));
const name = (x) => (typeof x === 'string' ? x : x.name);
export function input(id) {
  const bg = read(id), en = read(id, 'en');
  const rows = bg.ingredients.flatMap((g, gi) => g.items.map((it, ii) => { const e = en?.ingredients?.[gi]?.items?.[ii]; return { bg: name(it), en: e ? name(e) : name(it), group: g.title, ...(typeof it === 'string' ? {} : { a: it.amount, u: it.unit }) }; })).map((r, i) => ({ i, ...r }));
  return { id, rows, steps: { bg: bg.steps, en: en?.steps ?? bg.steps }, substitutions: { bg: bg.substitutions ?? [], en: en?.substitutions ?? [] }, publication: bg.publication, data: bg };
}
