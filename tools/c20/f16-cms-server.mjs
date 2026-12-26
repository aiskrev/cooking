// Администрацията с измислена тестова рецепта и тестов вход – само в контейнера на tools/c20/f16-cms.sh; базата и файловете са във временна папка.
import fs from 'node:fs'; import path from 'node:path';
import { serve } from '/app/node_modules/@hono/node-server/dist/index.mjs';
import { makeCtx } from '/app/cms/test/helpers.mjs';
const soup = { servings: 4, photos: { '01-test.webp': { alt: 'Тестова снимка за проверка', caption: 'Тестов кадър' } }, technique: 'Бавно варене.', temperature: 'Слаб огън.', tips: ['Сервирайте топла.', 'На снимките има магданоз, а в рецептата няма.'], ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }, { name: 'сол', scale: false }] }], steps: [{ text: 'Сварете водата.', time: 10 }, { text: 'Посолете.' }] };
const { ctx, rec } = await makeCtx({ recipes: { 'edna-supa': soup } });
const d = rec.photoDir(ctx, 'edna-supa'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, '01-test.webp'), Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64'));
await (await import('/app/cms/lib/auth.mjs')).createOwner(ctx, { email: 'owner@example.invalid', password: 'Силна-парола-2026!' });
serve({ fetch: (await import('/app/cms/app.mjs')).createApp(ctx).fetch, port: 8080, hostname: '0.0.0.0' }, () => console.log('готово'));
