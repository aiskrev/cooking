// Подготвя ИЗОЛИРАНА тестова среда за браузърните проверки на администрацията: собственик и една чернова с N различими снимки.
// Пуска се в контейнера (виж docs/admin/13-QA-TEST-RESULTS.md). Данните за вход се подават през средата и не се отпечатват.
//   CMS_ADMIN_EMAIL=… CMS_ADMIN_PASSWORD=… [SEED_PHOTOS=10] node cms/../tools/qa/seed-admin-fixture.mjs
import sharp from 'sharp';
import { createContext } from '../../cms/lib/ctx.mjs';
import { createOwner } from '../../cms/lib/auth.mjs';
import { writeRecipe, readRecipe, recordRevision } from '../../cms/lib/recipes.mjs';
import { processUpload } from '../../cms/lib/media.mjs';

const ctx = createContext();
const email = process.env.CMS_ADMIN_EMAIL, password = process.env.CMS_ADMIN_PASSWORD;
if (!email || !password) throw new Error('Задайте CMS_ADMIN_EMAIL и CMS_ADMIN_PASSWORD.');
if (!ctx.db.get('SELECT id FROM admin_users LIMIT 1')) await createOwner(ctx, { email, name: 'Тестов собственик', password });
// SEED_SLUG/SEED_TITLE/SEED_HUE – за втора тестова рецепта (местене и копиране на снимки между рецепти)
const slug = process.env.SEED_SLUG || 'test-priemen-test';
if (!readRecipe(ctx, slug)) {
  const d = {
    title: process.env.SEED_TITLE || 'Тестова рецепта за приемен тест', description: 'Изолирана тестова рецепта със снимки за проверка на подредбата.', date: '2026-01-01', status: 'reconstruction', review: true, illustrative: true,
    featured: false, publication: 'draft', collection: 'traditional', category: 'Основни ястия', method: [], tags: [], prepTime: 10, cookTime: 20, restTime: 0, servings: 4, photos: {},
    mise: [], ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }] }], steps: [{ text: 'Сварете водата.' }, { text: 'Сервирайте.' }], tips: [], mistakes: [], substitutions: [], allergens: [],
  };
  writeRecipe(ctx, slug, d, '');
  recordRevision(ctx, slug, 'create', d, '', null);
  const n = Number(process.env.SEED_PHOTOS || 10);
  const photos = {};
  for (let i = 0; i < n; i++) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${(i * 36 + Number(process.env.SEED_HUE || 0)) % 360},65%,${process.env.SEED_HUE ? 30 : 45}%)"/><text x="400" y="340" font-size="220" text-anchor="middle" fill="white" font-family="sans-serif">${i + 1}</text></svg>`;
    const buf = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
    const r = await processUpload(ctx, { slug, name: `kadar-${String(i + 1).padStart(2, '0')}.jpg`, buffer: buf, userId: null });
    if (!r.ok) throw new Error(r.error);
    photos[r.file] = { alt: `Тестов кадър номер ${i + 1}`, order: i + 1 };
  }
  const cur = readRecipe(ctx, slug).data;
  writeRecipe(ctx, slug, { ...cur, photos, cover: Object.keys(photos)[0] }, '');
}
console.log('Готово:', slug);
ctx.db.close();
