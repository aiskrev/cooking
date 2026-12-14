// V6 (§55): време на списъка/търсенето, чакащите промени и масово действие при 500 / 2000 / 5000 синтетични рецепти (временна папка в контейнера).
//   node tools/qa/v6-perf.mjs 500 2000 5000
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const sizes = process.argv.slice(2).map(Number).filter(Boolean);
for (const N of sizes.length ? sizes : [500]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-'));
  process.env.CONTENT_DIR = path.join(root, 'content'); process.env.DATA_DIR = path.join(root, 'data'); process.env.RELEASES_DIR = path.join(root, 'releases');
  const { createContext } = await import('../../cms/lib/ctx.mjs');
  const L = await import('../../cms/lib/lifecycle.mjs');
  const ctx = createContext();
  const cats = ['Супи', 'Десерти', 'Основни ястия', 'Салати'];
  for (let i = 0; i < N; i++) {
    const d = path.join(ctx.config.contentDir, `r-${i}`); fs.mkdirSync(d, { recursive: true });
    const ing = Array.from({ length: 12 }, (_, k) => `      - name: съставка ${k} ${i % 97}\n        amount: ${k + 1}\n        unit: г`).join('\n');
    const steps = Array.from({ length: 8 }, (_, k) => `  - text: Стъпка ${k} от рецепта номер ${i} с достатъчно дълъг текст за реалистичен размер.`).join('\n');
    fs.writeFileSync(path.join(d, 'index.md'), `---\ntitle: Рецепта номер ${i}\ndescription: Описание ${i}\ncategory: ${cats[i % 4]}\npublication: published\ndate: 2026-01-01\ningredients:\n  - items:\n${ing}\nsteps:\n${steps}\n---\n`);
  }
  const t = (label, fn) => { const a = performance.now(); const r = fn(); console.log(`N=${N} ${label}: ${Math.round(performance.now() - a)} ms`); return r; };
  t('списък, първо зареждане (без кеш)', () => L.queryRecipes(ctx, { page: 1, per: 30 }));
  t('списък, повторно', () => L.queryRecipes(ctx, { page: 2, per: 30 }));
  t('търсене по съставка', () => L.queryRecipes(ctx, { q: 'съставка 3', page: 1, per: 30 }));
  t('чакащи промени', () => L.pendingChanges(ctx));
  const slugs = Array.from({ length: 50 }, (_, i) => `r-${i}`);
  const who = { userId: null, email: 'perf@example.invalid' };
  const c = t('масова смяна на категория (50)', () => L.bulkApply(ctx, 'category', slugs, { category: 'Десерти', ...who })); console.log(`   успешни: ${c.done}/${c.total} ${c.results.find((z) => !z.ok)?.error ?? ''}`);
  const a = t('масово архивиране (50)', () => L.bulkApply(ctx, 'archive', slugs, who)); console.log(`   успешни: ${a.done}/${a.total}`);
  const x = t('масово изтриване (50)', () => L.bulkApply(ctx, 'trash', slugs, who)); console.log(`   успешни: ${x.done}/${x.total}`);
}
