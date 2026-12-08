// Категории (вид ястие): нова категория с имена на български и английски, преди към нея да има рецепти. Съществуващата таксономия не се пипа;
// преименуването и сливането са в api.mjs (taxonomy/rename). Създадените празни категории се пазят в _categories.json до рецептите.
import fs from 'node:fs';
import path from 'node:path';
import { vocabulary } from './recipes.mjs';
import { saveTaxonomyTerm } from './translations.mjs';

const fileOf = (ctx) => path.join(ctx.config.contentDir, '_categories.json');
export function readCreated(ctx) {
  try { const j = JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')); return Array.isArray(j.created) ? j.created : []; } catch { return []; }
}
function write(ctx, created) {
  const f = fileOf(ctx), tmp = f + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify({ version: 1, created }, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, f);
}
const err = (status, error) => ({ ok: false, status, error });

export function createCategory(ctx, { bg, en, descBg = '', descEn = '' }) {
  const b = String(bg ?? '').trim().slice(0, 60), e = String(en ?? '').trim().slice(0, 60);
  if (!b || !e) return err(422, 'Въведете име на български и на английски.');
  const exists = [...vocabulary(ctx).categories.map((c) => c.name), ...readCreated(ctx).map((c) => c.bg)].some((n) => n.toLowerCase() === b.toLowerCase());
  if (exists) return err(409, 'Вече има категория с това име.');
  const t = saveTaxonomyTerm(ctx, 'category', b, e);
  if (t.error) return err(t.status ?? 400, t.error);
  write(ctx, [...readCreated(ctx), { bg: b, en: e, descBg: String(descBg).slice(0, 400), descEn: String(descEn).slice(0, 400), at: Date.now() }]);
  return { ok: true };
}
/** Празна категория (без рецепти) може да се изтрие; категория с рецепти – само чрез сливане. */
export function deleteCategory(ctx, bg) {
  if (vocabulary(ctx).categories.some((c) => c.name === bg && c.count > 0)) return err(409, 'Към категорията има рецепти. Слейте я с друга (преименуване към съществуващо име).');
  const cur = readCreated(ctx);
  if (!cur.some((c) => c.bg === bg)) return err(404, 'Няма такава създадена категория.');
  write(ctx, cur.filter((c) => c.bg !== bg));
  return { ok: true };
}
export const forgetCategory = (ctx, bg) => { const cur = readCreated(ctx); if (cur.some((c) => c.bg === bg)) write(ctx, cur.filter((c) => c.bg !== bg)); };
