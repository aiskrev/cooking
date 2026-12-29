// Покритие на данните на новите функции: хранителни стойности (F05), източници (F16), замени (F08) и цени (F09). Само четене.
// Смята се със същите функции като сайта; „непокрита“ е сведение, не грешка в рецептата.
import fs from 'node:fs';
import { compute } from '../../../src/lib/nutrition/engine.ts';
import { matchLine } from '../../../src/lib/nutrition/match.ts';
import { ORIGIN_FILE, parseOrigin, splitContext } from '../../../src/lib/origin/index.ts';
import { badGeneralSwap, badRecipeSwap, optionsFor } from '../../../src/lib/swap/rules.ts';
import { registerCoverage } from '../checks/features.mjs';

const load = (f) => JSON.parse(fs.readFileSync(new URL(`../../../src/lib/${f}`, import.meta.url), 'utf8'));
const once = (fn) => { let v; return () => (v ??= fn()); };
const map = once(() => load('nutrition/map.json')), foods = once(() => load('nutrition/foods.json')), swaps = once(() => load('swap/swaps.json'));
const per100 = once(() => Object.fromEntries(Object.entries(foods().foods).map(([k, v]) => [k, v.n])));
const list = (x) => (Array.isArray(x) ? x : []), nameOf = (x) => (typeof x === 'string' ? x : x?.name ?? '');
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();
const WHY = { noamount: 'без количество', nofood: 'без хранителен запис', nounit: 'без тегло за мярката', swap: 'заменен продукт' };

registerCoverage({ id: 'nutrition', items: (ctx) => ctx.published().map(({ slug, bg }) => {
  const steps = list(bg.steps).map((s) => s?.text ?? '').join(' '), portions = bg.servings; let i = 0;
  const lines = list(bg.ingredients).flatMap((g) => list(g?.items).map((it) => ({ i: i++, n: nameOf(it), group: g.title, ...(typeof it === 'string' ? {} : { a: it?.amount, u: it?.unit, o: it?.note }) })))
    .map((x) => matchLine(map(), foods(), x, x.n, { steps, portions })).filter(Boolean);
  const r = lines.length ? compute(lines, per100(), 1, portions) : { status: 'none', missing: [], frying: [] };
  const miss = r.missing.filter((m) => m.key).map((m) => `${m.n} (${WHY[m.why] ?? m.why})`);
  return { slug, ok: r.status === 'ok', edit: `/admin/recipes/${slug}`, reason: 'няма надеждна оценка', evidence: miss.slice(0, 5).join('; ') || (r.frying?.length ? 'мазнина за пържене' : 'няма разпознати продукти') };
}) });

registerCoverage({ id: 'sources', items: (ctx) => {
  const origin = parseOrigin(ctx.json(ORIGIN_FILE));
  return ctx.published().map(({ slug, bg }) => ({ slug, ok: !!origin.trials[slug] || splitContext(bg.context, bg.context).sourced, edit: `/admin/recipes/${slug}`, reason: 'няма записан източник и проба от редакцията' }));
} });

registerCoverage({ id: 'substitutions', items: (ctx) => ctx.published().map(({ slug, bg, en }) => {
  const rows = list(bg.ingredients).flatMap((g, gi) => list(g?.items).map((it, ii) => ({ bg: nameOf(it), en: nameOf(en?.ingredients?.[gi]?.items?.[ii]) || nameOf(it), group: g.title, ...(typeof it === 'string' ? {} : { a: it?.amount, u: it?.unit }) }))).map((r, i) => ({ ...r, i }));
  const opts = optionsFor(swaps(), { id: slug, rows, steps: { bg: list(bg.steps), en: list(en?.steps ?? bg.steps) }, substitutions: { bg: list(bg.substitutions), en: list(en?.substitutions) } });
  return { slug, ok: opts.some((o) => o.opts.length), edit: `/admin/recipes/${slug}`, reason: 'за нито един продукт няма допустим заместител' };
}) });

// Сайтът няма собствени цени: посетителят ги въвежда и стоят само в неговия браузър. Липсата им не е „наред“, а неприложимо.
registerCoverage({ id: 'prices', items: () => ({ skipped: 'на сайта няма цени за проверка: въвежда ги посетителят и се пазят само в неговия браузър; срокът им се проверява там' }) });

export const checks = [{
  id: 'features-swap-data', module: 'features', title: 'Замени: остарели и невалидни записи в справочника', scope: 'global',
  run(ctx, emit) {
    const data = swaps(), live = new Map(ctx.published().map((i) => [i.slug, i.bg]));
    const issue = (code, severity, slug, locus, cause, expected, actual) => emit({ code, severity, certainty: 'proven', slug, locus, cause, evidence: `${locus}: ${actual}`, expected, actual });
    for (const x of data.recipes) {
      const bad = badRecipeSwap(x), bg = live.get(x.recipe);
      if (bad.length) issue('swap-invalid', 'error', '', `${x.recipe}/${flat(x.text).slice(0, 60)}`, 'Невалиден запис за замяна (не се показва на сайта)', 'валиден запис', bad.join('; '));
      if (bg && !list(bg.substitutions).some((s) => flat(s) === flat(x.text))) issue('swap-stale', 'warning', x.recipe, flat(x.text).slice(0, 60), 'Текстът за замяна в рецептата е променен след извличането; записът не се показва', 'текст от рецептата', 'няма такъв текст');
    }
    for (const x of data.suggestions) { const bad = badGeneralSwap(x, data.words); if (bad.length) issue('swap-invalid', 'error', '', `${x.from} → ${x.to?.bg}`, 'Невалидно общо предложение (не се показва на сайта)', 'валиден запис', bad.join('; ')); }
    return { checked: data.recipes.length + data.suggestions.length };
  },
}];
