// Кулинарни области (F12): повторени идентификатори, решения за липсващи адреси, източник без дата. Само четене.
import fs from 'node:fs';
import path from 'node:path';
import { DECISIONS_FILE, hasRegion, parseDecisions } from '../../../src/lib/bulgaria/core.ts';
import { registerCoverage } from '../checks/features.mjs';

const EDIT = '/admin/regions';
const read = (ctx) => { const f = path.join(ctx.appDir, 'src/lib/bulgaria/regions.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };

export const checks = [{
  id: 'features-bulgaria', module: 'features', title: 'Кулинарни области: идентификатори, адреси и източници', scope: 'global',
  run(ctx, emit) {
    const data = read(ctx);
    if (!data) return { skipped: 'файлът с областите го няма' };
    const issue = (code, severity, locus, cause, expected, actual) => emit({ code, severity, certainty: 'proven', locus, edit: EDIT, cause, evidence: `${locus}: ${actual}`, expected, actual });
    const ids = data.regions.map((r) => r.id);
    for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) issue('region-duplicate-id', 'error', id, 'Повторен идентификатор на област', 'уникален', 'два и повече пъти');
    const raw = ctx.json(DECISIONS_FILE), live = new Set(ctx.published().map((i) => i.slug));
    const known = parseDecisions(raw, ids);
    for (const [slug, list] of Object.entries(raw?.recipes ?? {})) {
      if (!live.has(slug)) issue('region-missing-recipe', 'warning', slug, 'Решение за липсваща или непубликувана рецепта (не се показва на сайта)', 'публикувана рецепта', 'няма');
      for (const id of Object.keys(list ?? {})) if (!known[slug]?.[id]) issue('region-bad-decision', 'warning', `${slug}/${id}`, 'Невалиден запис: непозната област, състояние или липсващ вид', 'област, състояние и вид', 'пренебрегнат');
    }
    for (const [id, s] of Object.entries(data.sources)) if (!/^\d{4}-\d\d-\d\d$/.test(s.checked ?? '') || !/^https:\/\//.test(s.url ?? '')) issue('region-source-undated', 'warning', `source/${id}`, 'Източник без адрес или без дата на проверка', 'адрес https и дата', `${s.url ?? '—'} · ${s.checked ?? 'без дата'}`);
    return { checked: data.regions.length };
  },
}];

registerCoverage({ id: 'regions', items: (ctx) => {
  const data = read(ctx);
  if (!data) return [];
  const decisions = parseDecisions(ctx.json(DECISIONS_FILE), data.regions.map((r) => r.id));
  return ctx.published().filter((i) => i.bg.cuisine === 'Българска').map(({ slug }) => ({ slug, ok: hasRegion(decisions, slug), reason: 'неуточнен произход: няма потвърдена от редактор област', edit: EDIT }));
} });
