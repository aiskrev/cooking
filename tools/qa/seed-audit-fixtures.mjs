// Тестови данни за одита на v5 – САМО в изолирана среда (празна CONTENT_DIR, временна DATA_DIR). Не отпечатва пароли.
//   CMS_ADMIN_EMAIL=… CMS_ADMIN_PASSWORD=… node tools/qa/seed-audit-fixtures.mjs
// Рецепти:
//   audit-a – 10 различни снимки IMG01..IMG10 (заглавна IMG10, герой IMG09, социална IMG08, стъпка 1 → IMG04), BG+EN
//   audit-b – 5 снимки; audit-c – файл със същото име като в A, но друго съдържание; същото съдържание като IMG05 под друго име;
//   снимка със завъртане; audit-one – 1 снимка; audit-fifty – 50 снимки; audit-zero – без снимки
// Потребители: собственик + по един за всяка роля (admin, editor, translator, moderator, viewer), с една и съща тестова парола.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { createContext } from '../../cms/lib/ctx.mjs';
import { createOwner } from '../../cms/lib/auth.mjs';
import { createAdmin } from '../../cms/lib/admins.mjs';
import { writeRecipe, readRecipe, recordRevision, photoDir } from '../../cms/lib/recipes.mjs';
import { processUpload, applyRotation } from '../../cms/lib/media.mjs';
import { writeTranslation } from '../../cms/lib/translations.mjs';

const ctx = createContext();
const email = process.env.CMS_ADMIN_EMAIL, password = process.env.CMS_ADMIN_PASSWORD;
if (!email || !password) throw new Error('Задайте CMS_ADMIN_EMAIL и CMS_ADMIN_PASSWORD.');
if (!ctx.config.contentDir || ctx.config.contentDir.includes('src/content/recipes')) throw new Error('Отказ: CONTENT_DIR трябва да е изолирана тестова папка.');
if (!ctx.db.get('SELECT id FROM admin_users LIMIT 1')) {
  await createOwner(ctx, { email, name: 'Одит собственик', password });
  for (const role of ['admin', 'editor', 'translator', 'moderator', 'viewer']) {
    await createAdmin(ctx, { email: `${role}@example.test`, name: `Одит ${role}`, password, role });
  }
  ctx.db.run('UPDATE admin_users SET must_change_password = 0');
}

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
let seedNo = 0;
async function photo(label, hue, w = 800, h = 600) {
  seedNo++;
  // различен шум във всяка снимка → уникален SHA-256 и различим кадър
  const dots = Array.from({ length: 24 }, (_, i) => `<circle cx="${(seedNo * 97 + i * 53) % w}" cy="${(seedNo * 61 + i * 37) % h}" r="${6 + (i % 5) * 3}" fill="hsl(${(hue + i * 15) % 360},70%,${30 + (i % 4) * 12}%)"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="hsl(${hue},60%,42%)"/>${dots}<rect x="${w / 2 - 170}" y="${h / 2 - 90}" width="340" height="180" rx="20" fill="#fff"/><text x="${w / 2}" y="${h / 2 + 40}" font-size="110" text-anchor="middle" fill="#111" font-family="sans-serif" font-weight="bold">${label}</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
}
const blank = (title) => ({
  title, description: `Изолирана тестова рецепта за одита (${title}).`, date: '2026-01-01', status: 'reconstruction', review: true, illustrative: true,
  featured: false, publication: 'published', collection: 'traditional', category: 'Основни ястия', method: [], tags: [], prepTime: 10, cookTime: 20, restTime: 0, servings: 4, photos: {},
  mise: [], ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }] }], steps: [{ text: 'Подгответе продуктите.' }, { text: 'Сварете.' }, { text: 'Сервирайте.' }],
  tips: [], mistakes: [], substitutions: [], allergens: [],
});
const ids = {}; // етикет → файл
async function recipe(slug, title, labels, hue, extra = () => ({})) {
  if (readRecipe(ctx, slug)) return;
  const d = blank(title);
  writeRecipe(ctx, slug, d, '');
  recordRevision(ctx, slug, 'create', d, '', null);
  const photos = {};
  for (let i = 0; i < labels.length; i++) {
    const r = await processUpload(ctx, { slug, name: `${labels[i]}.jpg`, buffer: await photo(labels[i], (hue + i * 33) % 360), userId: null });
    if (!r.ok) throw new Error(`${slug}/${labels[i]}: ${r.error}`);
    ids[`${slug}:${labels[i]}`] = r.file;
    photos[r.file] = { alt: `Одит ${title}: кадър ${labels[i]}`, caption: `Подпис ${labels[i]}`, order: i + 1 };
  }
  const cur = readRecipe(ctx, slug).data;
  const data = { ...cur, photos, cover: Object.keys(photos).at(-1) ?? '', ...extra(Object.keys(photos)) };
  if (!data.cover) delete data.cover;
  writeRecipe(ctx, slug, data, '');
  // пълен набор полета (схемата на сайта за EN ги изисква – иначе сглобяването в стейджинг спира)
  const en = { ...data, title: `EN ${title}`, description: `Isolated audit recipe (${slug}).`, photos: Object.fromEntries(Object.entries(photos).map(([f, m]) => [f, { alt: `EN audit ${m.alt}`, caption: `EN caption`, order: m.order }])) };
  writeTranslation(ctx, slug, { ...en, translation: { status: 'draft' } }, '');
}
const A = Array.from({ length: 10 }, (_, i) => `IMG${String(i + 1).padStart(2, '0')}`);
await recipe('audit-a', 'Одит рецепта А', A, 0, (f) => ({ cover: f[9], hero: f[8], social: f[7], steps: blank('').steps.map((s, i) => (i === 0 ? { ...s, photo: f[3] } : s)) }));
await recipe('audit-b', 'Одит рецепта Б', ['B01', 'B02', 'B03', 'B04', 'B05'], 200);
await recipe('audit-c', 'Одит рецепта В', ['C01', 'C02', 'C03'], 120);
await recipe('audit-one', 'Одит една снимка', ['ONE'], 60);
await recipe('audit-fifty', 'Одит петдесет снимки', Array.from({ length: 50 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`), 300);
// без снимки – чернова: публикувана рецепта без снимка спира публикуването (D-21), а стейджингът публикува всички тестови рецепти
await recipe('audit-zero', 'Одит без снимки', [], 0, () => ({ publication: 'draft' }));

// В: файл със същото име като IMG01 от А, но друго съдържание; същото съдържание като IMG05 под друго име; завъртане на C01
const cdir = photoDir(ctx, 'audit-c');
const fA1 = ids['audit-a:IMG01'], fA5 = ids['audit-a:IMG05'];
if (fA1 && !fs.existsSync(path.join(cdir, fA1))) {
  const c = readRecipe(ctx, 'audit-c').data;
  fs.writeFileSync(path.join(cdir, fA1), await sharp(await photo('C-SAME-NAME', 30)).webp({ quality: 82 }).toBuffer());
  fs.copyFileSync(path.join(photoDir(ctx, 'audit-a'), fA5), path.join(cdir, 'same-content-as-a05.webp'));
  c.photos[fA1] = { alt: 'Одит В: същото име като IMG01 на А, друго съдържание', order: 4 };
  c.photos['same-content-as-a05.webp'] = { alt: 'Одит В: същото съдържание като IMG05 на А', order: 5 };
  writeRecipe(ctx, 'audit-c', c, '');
  const en = { ...c, title: 'EN Одит рецепта В', description: 'Isolated audit recipe (audit-c).', photos: Object.fromEntries(Object.entries(c.photos).map(([f, m]) => [f, { alt: `EN ${m.alt}`, order: m.order }])), translation: { status: 'draft' } };
  writeTranslation(ctx, 'audit-c', en, '');
  await applyRotation(ctx, 'audit-c', ids['audit-c:C01'], 90);
}

// отпечатък на всички файлове (снимки и оригинали) – за проверката на целостта след теста
const hashes = {};
for (const slug of fs.readdirSync(ctx.config.contentDir)) {
  const pd = path.join(ctx.config.contentDir, slug, 'photos');
  if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd)) hashes[`content/${slug}/${f}`] = sha(fs.readFileSync(path.join(pd, f)));
}
const od = ctx.paths.originals;
if (od && fs.existsSync(od)) for (const slug of fs.readdirSync(od)) { const d = path.join(od, slug); if (fs.statSync(d).isDirectory()) for (const f of fs.readdirSync(d)) hashes[`originals/${slug}/${f}`] = sha(fs.readFileSync(path.join(d, f))); }
fs.writeFileSync(path.join(ctx.config.dataDir, 'audit-seed.json'), JSON.stringify({ ids, hashes }, null, 1));
console.log('Готово: одитни рецепти', Object.keys(ids).length, 'снимки;', Object.keys(hashes).length, 'файла с отпечатък');
ctx.db.close();
