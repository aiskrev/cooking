// Сезонен календар (F13): период без колекция, адрес на липсваща рецепта, източник без дата на проверка. Само четене.
import fs from 'node:fs';
import path from 'node:path';
import { applyOverrides, collect, MIN_ITEMS, OVERRIDES_FILE, readOverrides } from '../../../src/lib/seasons/core.ts';

const EDIT = '/admin/seasons';
export const checks = [{
  id: 'features-seasons', module: 'features', title: 'Сезонен календар: колекции, адреси и източници', scope: 'global',
  run(ctx, emit) {
    const file = path.join(ctx.appDir, 'src/lib/seasons/periods.json');
    if (!fs.existsSync(file)) return { skipped: 'файлът с периодите го няма' };
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const issue = (code, severity, locus, cause, expected, actual) => emit({ code, severity, certainty: 'proven', locus, edit: EDIT, cause, evidence: `${locus}: ${actual}`, expected, actual });
    const overrides = readOverrides(ctx.json(OVERRIDES_FILE), data.periods.map((p) => p.id));
    const items = ctx.published().filter((i) => ctx.photos(i.slug).length).map((i) => ({ slug: i.slug, tags: i.bg.tags ?? [] })), known = new Set(items.map((i) => i.slug));
    for (const p of applyOverrides(data.periods, overrides)) {
      const o = overrides[p.id] ?? {};
      if (!p.off) {
        const c = collect(p, items, o);
        if (!c.slugs.length) issue('season-empty', 'error', p.id, 'Период без колекция: няма нито една рецепта за показване', `поне ${MIN_ITEMS} рецепти`, '0 рецепти');
        else if (c.fallback) issue('season-fallback', 'warning', p.id, 'Периодът се допълва от резервната селекция', `поне ${MIN_ITEMS} подходящи рецепти`, 'по-малко');
      }
      const missing = [...new Set([...p.slugs, ...p.fallback, ...(o.add ?? [])])].filter((s) => !known.has(s));
      for (const slug of missing) issue('season-missing-recipe', 'warning', `${p.id}/${slug}`, 'Адрес на липсваща, непубликувана или без снимка рецепта', 'публикувана рецепта със снимка', slug);
      if (!p.sources?.length) issue('season-no-source', 'warning', p.id, 'Период без източник', 'поне един източник', 'няма');
    }
    for (const [id, s] of Object.entries(data.sources)) if (!/^\d{4}-\d\d-\d\d$/.test(s.checked ?? '') || !/^https:\/\//.test(s.url ?? '')) issue('season-source-undated', 'warning', `source/${id}`, 'Източник без адрес или без дата на проверка', 'адрес https и дата ГГГГ-ММ-ДД', `${s.url ?? '—'} · ${s.checked ?? 'без дата'}`);
    return { checked: data.periods.length };
  },
}];
