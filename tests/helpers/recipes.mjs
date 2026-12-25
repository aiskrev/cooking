// Истинските рецепти от src/content/recipes за тестове на логика: по един запис с редовете на двата езика (както JSON-ът на страницата)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const YAML = (() => { try { return require('yaml'); } catch { return createRequire('/app/package.json')('yaml'); } })();
const dir = new URL('../../src/content/recipes/', import.meta.url);
const front = (f) => { const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(f, 'utf8')); return m && YAML.parse(m[1]); };
const ing = (i) => (typeof i === 'string' ? { n: i, s: false } : { ...(i.amount ? { a: i.amount } : {}), ...(i.unit ? { u: i.unit } : {}), n: i.name, ...(i.note ? { o: i.note } : {}), s: i.scale !== false && !!i.amount });
const flat = (d) => (d.ingredients ?? []).flatMap((g) => g.items.map(ing));
export function realRecipes() {
  const out = [];
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('_')) continue;
    const at = (n) => new URL(`${d.name}/${n}`, dir), file = ['index.md'].map(at).find((f) => fs.existsSync(f)); if (!file) continue;
    const bg = front(file), enFile = ['index.en.md'].map(at).find((f) => fs.existsSync(f)), en = enFile && front(enFile);
    if (bg?.ingredients) out.push({ id: d.name, servings: bg.servings, time: bg.prepTime + bg.cookTime + (bg.restTime ?? 0), titles: { bg: bg.title, ...(en ? { en: en.title } : {}) }, lines: { bg: flat(bg), ...(en ? { en: flat(en) } : {}) } });
  }
  return out;
}
