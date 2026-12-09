// V6: синтетични данни за ИЗОЛИРАНА тестова среда (никога срещу production). Пуска се в контейнера с DATA_DIR/CONTENT_DIR на тестовата среда.
// Създава: собственик (парола от PW_FILE), рецепти A (10 снимки, BG+EN), B (5 снимки, BG+EN), C (чернова), архивирана, с една снимка, без снимки,
// без превод и голяма галерия. Всяка снимка е различна (уникален цвят и номер), за да се проверява самоличността ѝ по контролна сума.
// Употреба: node tools/qa/v6-seed.mjs <файл-за-парола>
import fs from 'node:fs';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { createContext } from '../../cms/lib/ctx.mjs';
import { createOwner } from '../../cms/lib/auth.mjs';
import { writeRecipe, readRecipe, listPhotoFiles, recordRevision } from '../../cms/lib/recipes.mjs';
import { processUpload } from '../../cms/lib/media.mjs';
import { saveTranslation } from '../../cms/lib/translations.mjs';
import { ensureRegistry, setRecipeCuisines } from '../../cms/lib/cuisines.mjs';

const pwFile = process.argv[2];
const ctx = createContext();
const pw = fs.existsSync(pwFile) ? fs.readFileSync(pwFile, 'utf8').trim() : (() => { const p = 'QA-' + crypto.randomBytes(9).toString('base64url') + '!9a'; fs.writeFileSync(pwFile, p); return p; })();
if (!ctx.db.get('SELECT 1 AS x FROM admin_users LIMIT 1')) await createOwner(ctx, { email: 'qa-owner@example.invalid', name: 'QA собственик', password: pw });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
ensureRegistry(ctx);

const today = '2026-12-01';
const photo = async (n, tag) => {
  const hue = (n * 47 + tag.length * 13) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1067"><rect width="100%" height="100%" fill="hsl(${hue},60%,${35 + (n % 5) * 8}%)"/><text x="50%" y="50%" font-size="220" font-family="sans-serif" fill="white" text-anchor="middle">${tag}${n}</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
};
const base = (title, o = {}) => ({
  title, description: `Синтетична рецепта „${title}“ за проверка на администрацията – достатъчно дълго описание.`, date: today, status: 'verified', review: false, illustrative: true,
  featured: false, publication: 'published', collection: 'traditional', category: 'Супи', method: [], tags: ['празнично'], prepTime: 10, cookTime: 20, restTime: 0, servings: 4, difficulty: 'лесна', photos: {},
  mise: [], ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }, { name: 'сол', amount: 5, unit: 'г', scale: true }] }],
  steps: [{ text: `Подгответе ${title.toLowerCase()} по синтетичните указания.` }, { text: 'Сервирайте топло.' }], tips: [], mistakes: [], substitutions: [], allergens: [], ...o,
});
async function make(slug, title, n, tag, o = {}, { translate = false } = {}) {
  writeRecipe(ctx, slug, base(title, o), '');
  for (let i = 1; i <= n; i++) {
    const r = await processUpload(ctx, { slug, name: `${tag}${i}.jpg`, buffer: await photo(i, tag), userId: 1 });
    if (!r.ok) throw new Error(`${slug}: ${r.error}`);
  }
  const files = listPhotoFiles(ctx, slug);
  const cur = readRecipe(ctx, slug);
  const photos = Object.fromEntries(files.map((f, i) => [f, { alt: `Снимка ${i + 1} от рецептата ${title}` }]));
  const steps = cur.data.steps.map((s, i) => (files[i] ? { ...s, photo: files[i] } : s));
  const data = { ...cur.data, photos, steps, ...(files.length ? { cover: files[0], hero: files[Math.min(1, files.length - 1)], social: files[files.length - 1] } : {}) };
  writeRecipe(ctx, slug, data, '');
  recordRevision(ctx, slug, 'seed', data, '', 1);
  if (translate) {
    const rec = readRecipe(ctx, slug);
    const payload = { title: 'Test recipe ' + tag, description: 'A synthetic English description for test recipe ' + tag + ', long enough for validation.',
      ingredients: [{ items: [{ name: 'water' }, { name: 'salt' }] }], steps: [{ text: 'Prepare the recipe following the synthetic instructions.' }, { text: 'Serve warm.' }],
      photos: Object.fromEntries(files.map((f, i) => [f, { alt: 'Photo ' + (i + 1) + ' of the synthetic recipe ' + tag }])) };
    const st = saveTranslation(ctx, slug, rec, { payload, status: 'published', reviewed: true }, 1);
    console.log(`превод ${slug}:`, st.ok ? 'published' : `НЕ е публикуван (${st.error} ${JSON.stringify(st.errors ?? '')})`);
  }
  return files;
}

const EXTRA = process.argv[3] === 'extra';
const disposables = async () => { for (const i of [1, 2, 3]) await make(`qa-disp-${i}`, `Тест за масово изтриване ${i}`, 1, `D${i}`, { category: 'Основни ястия' }); };
if (EXTRA) { await disposables(); console.log('Добавени 3 за еднократна употреба.'); process.exit(0); }
await make('qa-recipe-a', 'Тест рецепта А', 10, 'A', { category: 'Супи', featured: true }, { translate: true });
await make('qa-recipe-b', 'Тест рецепта Б', 5, 'B', { category: 'Мезета и закуски' }, { translate: true });
await make('qa-recipe-c', 'Тест чернова В', 3, 'C', { category: 'Основни ястия', publication: 'draft' });
await make('qa-archived', 'Тест архивирана', 2, 'R', { category: 'Десерти', publication: 'archived' });
await make('qa-one-photo', 'Тест с една снимка', 1, 'O', { category: 'Мезета и закуски' });
await make('qa-no-photo', 'Тест без снимки', 0, 'N', { category: 'Супи', publication: 'draft' });
await disposables();
await make('qa-big', 'Тест с голяма галерия', 24, 'G', { category: 'Основни ястия' });
for (const [s, c] of [['qa-recipe-a', 'italian'], ['qa-recipe-b', 'japanese'], ['qa-one-photo', 'bulgarian']]) setRecipeCuisines(ctx, s, [c]);
// знакът остава включен (целевото състояние на сайта): публикуването без него се отхвърля от проверката на защитата на снимките
console.log('Готово. Рецепти:', fs.readdirSync(ctx.config.contentDir).filter((x) => x.startsWith('qa-')).join(', '));
