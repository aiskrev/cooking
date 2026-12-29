// Отпечатъкът в сглобените страници съвпада ли с този, който сървърът смята от файловете – за всички рецепти в набора, BG и EN. Пуска се от f07-ai.sh.
import fs from 'node:fs'; import { createContext } from '/app/cms/lib/ctx.mjs'; import { published } from '/app/cms/lib/assist/source.mjs';
const ctx = createContext(); let n = 0; const bad = [];
for (const [l, dir] of [['bg', '/d/dist/bg/recepti'], ['en', '/d/dist/en/recipes']]) for (const id of fs.readdirSync(dir)) {
  const f = `${dir}/${id}/index.html`, m = fs.existsSync(f) && /id="assist-data">([^<]*)</.exec(fs.readFileSync(f, 'utf8')); if (!m) continue;
  const r = published(ctx, id, l, JSON.parse(m[1]).v); n++; if (r.error) bad.push(`${l} ${id}: ${r.status}`);
}
ctx.db.close(); console.log(`версии: ${n - bad.length} от ${n} съвпадат`); if (bad.length || n < 60) { console.log(bad.join('\n')); process.exit(1); }
