// Измислен набор за проверката на качеството: две чисти рецепти („проба“) и умишлено счупване с известен списък проблеми.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import YAML from 'yaml';
import { sourceHash } from '../../scripts/lib/translation.mjs';

const md = (d, body) => `---\n${YAML.stringify(d, { lineWidth: 0 })}---\n\n${body}\n`;
const wave = (seed) => { const w = 90, h = 80, b = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 128 + 120 * Math.sin((x * (seed % 7 + 1)) / 9 + seed) * Math.cos((y * (seed % 5 + 1)) / 8 + seed * 2); b.fill(Math.max(0, Math.min(255, v)), (y * w + x) * 3, (y * w + x) * 3 + 3); } return sharp(b, { raw: { width: w, height: h, channels: 3 } }); };
export const photo = (file, seed, quality = 80) => wave(seed).webp({ quality }).toFile(file);

const SOUP = {
  slug: 'probna-supa', photos: [['01-gotovo.webp', 11, 'Готовата пробна супа в купа', 'Готовата супа', 'The finished test soup in a bowl', 'The finished soup'], ['02-ryazane.webp', 23, 'Нарязани картофи на дъска', 'Нарязани картофи', 'Chopped potatoes on a board', 'Chopped potatoes'], ['03-varene.webp', 37, 'Супата ври в тенджера', 'Супата ври в тенджерата', 'The soup simmering in a pot', 'The soup simmering in the pot']],
  bg: { title: 'Пробна картофена супа', description: 'Измислена супа само за тестове на проверката.', category: 'Супи', cuisine: 'Българска', method: ['Варене'], tags: [], date: '2026-01-02', difficulty: 'лесна', servings: 4, prepTime: 15, cookTime: 30, restTime: 0, allergens: ['Мляко и млечни продукти'],
    ingredients: [{ items: [{ amount: 600, unit: 'г', name: 'картофи' }, { amount: 1, unit: 'л', name: 'вода' }, { amount: 100, unit: 'мл', name: 'прясно мляко' }, { name: 'сол' }] }],
    steps: [{ title: 'Нарежете картофите', text: 'Обелете картофите и ги нарежете на кубчета.', time: 10, photo: '02-ryazane.webp' }, { title: 'Сварете супата', text: 'Варете картофите във вода 25 минути, посолете и налейте млякото в супата.', time: 25, photo: '03-varene.webp' }] },
  en: { title: 'Test potato soup', description: 'A made-up soup used only to test the checks.', ingredients: ['potatoes', 'water', 'fresh milk', 'salt'], steps: [['Chop the potatoes', 'Peel the potatoes and cut them into cubes.'], ['Boil the soup', 'Boil the potatoes in the water for 25 minutes, season with salt and pour the milk into the soup.']] },
};
const CAKE = {
  slug: 'proben-keks', photos: [['01-gotovo.webp', 53, 'Нарязан пробен кекс върху дъска', 'Нарязан кекс', 'A sliced test cake on a board', 'A sliced cake'], ['02-smes.webp', 71, 'Сместа за кекса в купа', 'Сместа с яйцата', 'The cake batter in a bowl', 'The batter with the eggs'], ['03-pechene.webp', 89, 'Кексът се пече във фурната', 'Кексът се пече', 'The cake baking in the oven', 'The cake baking']],
  bg: { title: 'Измислен лимонов кекс', description: 'Измислен кекс само за тестове на проверката.', category: 'Десерти', cuisine: 'Българска', method: ['Печене'], tags: [], date: '2026-01-03', difficulty: 'лесна', servings: 8, prepTime: 15, cookTime: 40, restTime: 0, allergens: ['Глутен', 'Яйца'],
    ingredients: [{ items: [{ amount: 250, unit: 'г', name: 'пшенично брашно' }, { amount: 3, name: 'яйца' }, { amount: 150, unit: 'г', name: 'захар' }, { amount: 1, name: 'лимон' }] }],
    steps: [{ title: 'Разбийте яйцата', text: 'Разбийте яйцата със захарта и добавете брашното и сока от лимона.', time: 10, photo: '02-smes.webp' }, { title: 'Изпечете кекса', text: 'Печете на 180 °C 40 минути.', time: 40, photo: '03-pechene.webp' }] },
  en: { title: 'Made-up lemon cake', description: 'A made-up cake used only to test the checks.', ingredients: ['plain flour', 'eggs', 'sugar', 'lemon'], steps: [['Beat the eggs', 'Beat the eggs with the sugar and add the flour and the lemon juice.'], ['Bake the cake', 'Bake at 180 °C for 40 minutes.']] },
};

async function write(root, { slug, photos, bg: base, en: tr }, tax) {
  const dir = path.join(root, slug), T = (g, v) => tax[g][v], body = 'Пробен текст.';
  const meta = (a, c) => Object.fromEntries(photos.map((p, i) => [p[0], { alt: p[a], caption: p[c], order: i + 1 }]));
  const bg = { ...base, status: 'reconstruction', review: true, publication: 'published', cover: photos[0][0], photos: meta(2, 3) };
  const { publication, ...shared } = bg;
  const en = { ...shared, title: tr.title, description: tr.description, category: T('category', bg.category), cuisine: T('cuisine', bg.cuisine), difficulty: T('difficulty', bg.difficulty), method: bg.method.map((m) => T('method', m)), allergens: bg.allergens.map((m) => T('allergen', m)), photos: meta(4, 5),
    ingredients: [{ items: bg.ingredients[0].items.map((x, i) => ({ ...x, ...(x.unit ? { unit: T('unit', x.unit) } : {}), name: tr.ingredients[i] })) }], steps: bg.steps.map((s, i) => ({ ...s, title: tr.steps[i][0], text: tr.steps[i][1] })), translation: { status: 'published', sourceHash: sourceHash(bg, body), translatedAt: '2026-01-05' } };
  fs.mkdirSync(path.join(dir, 'photos'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.md'), md(bg, body)); fs.writeFileSync(path.join(dir, 'index.en.md'), md(en, 'Test text.'));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ photos: Object.fromEntries(photos.map((p) => [p[0], { sourceName: `proba-${slug}-${p[0]}`, sourceSha256: `${slug}-${p[0]}` }])) }));
  for (const p of photos) await photo(path.join(dir, 'photos', p[0]), p[1]);
}
const taxonomy = () => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../src/i18n/taxonomy.json'), 'utf8'));
export async function cleanSet(root) { const t = taxonomy(); await write(root, SOUP, t); await write(root, CAKE, t); }
export function edit(root, slug, file, fn) { const f = path.join(root, slug, file), a = fs.readFileSync(f, 'utf8'), b = fn(a); if (a === b) throw new Error(`Пробата не промени ${slug}/${file}`); fs.writeFileSync(f, b); }

/** Умишлени дефекти. Всеки ред долу е точно един очакван проблем. */
export const DEFECTS = [
  'recipes/unknown-unit[bg] probna-supa', 'recipes/amount-outlier[bg] probna-supa', 'recipes/unused-ingredient[bg] probna-supa', 'recipes/missing-ingredient[bg] proben-keks', 'recipes/step-times-exceed-total[bg] proben-keks',
  'photos/step-photo-missing[bg] probna-supa', 'photos/photo-missing[bg] probna-supa', 'photos/duplicate-file proben-keks', 'photos/order-duplicate proben-keks', 'photos/order-partial proben-keks', 'photos/photo-no-alt[bg] proben-keks', 'photos/photo-no-origin[bg] proben-keks', 'photos/similar-frames proben-keks', 'photos/cover-differs proben-keks',
  'translations/outdated[en] probna-supa', 'translations/units-numbers[en] probna-supa', 'translations/units-numbers[en] probna-supa', 'translations/step[en] probna-supa',
  'translations/unpublished[en] proben-keks', 'translations/outdated[en] proben-keks', 'translations/numbers[en] proben-keks', 'translations/photos[en] proben-keks',
  'content/caption-mismatch probna-supa', 'content/not-published probna-chernova', 'translations/missing[en] probna-chernova', 'photos/no-photos probna-chernova',
];
export async function breakSet(root) {
  // супа: непозната единица, огромно количество, неизползван продукт, липсващ кадър, подпис без връзка с текста; преводът остава стар
  edit(root, 'probna-supa', 'index.md', (s) => s.replace('unit: мл', 'unit: шепи').replace('amount: 600', 'amount: 9000').replace('      - name: сол\n', '      - name: сол\n      - name: канела на пръчка\n').replace('photo: 03-varene.webp', 'photo: 09-lipsva.webp').replace('caption: Нарязани картофи', 'caption: Бъркане с дървена лъжица'));
  edit(root, 'probna-supa', 'index.en.md', (s) => s.replace('      - name: salt\n', '      - name: salt\n      - name: cinnamon stick\n'));
  // кекс: продукт само в стъпката, времена над общото, еднакъв файл, почти същият кадър, повторен номер, непубликуван превод с друга корица
  const p = path.join(root, 'proben-keks/photos'); fs.copyFileSync(path.join(p, '01-gotovo.webp'), path.join(p, '05-kopie.webp')); await photo(path.join(p, '04-blizko.webp'), 71, 60);
  edit(root, 'proben-keks', 'index.md', (s) => s.replace('сока от лимона.', 'сока от лимона и щипка канела.').replace('    time: 40', '    time: 400').replace('  02-smes.webp:', '  04-blizko.webp:\n    alt: Сместа отблизо\n    caption: Отблизо\n    order: 2\n  02-smes.webp:'));
  edit(root, 'proben-keks', 'index.en.md', (s) => s.replace('status: published', 'status: draft').replace('cover: 01-gotovo.webp', 'cover: 02-smes.webp'));
  const m = path.join(root, 'proben-keks/manifest.json'), j = JSON.parse(fs.readFileSync(m, 'utf8')); j.photos['04-blizko.webp'] = { sourceName: 'proba' }; fs.writeFileSync(m, JSON.stringify(j));
  // чернова без превод и снимки
  const d = path.join(root, 'probna-chernova'); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'index.md'), md({ title: 'Недовършена проба', description: 'Измислена чернова.', category: 'Супи', method: ['Варене'], date: '2026-01-04', servings: 2, prepTime: 5, cookTime: 10, status: 'reconstruction', review: true, publication: 'draft', ingredients: [{ items: ['леща'] }], steps: [{ text: 'Сварете лещата.' }] }, 'Проба.'));
}
