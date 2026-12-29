// Нови функции: покритие на данните им, празни колекции и статус на тестовете.
// Всеки модул регистрира покритието си с registerCoverage() от файл в scripts/quality/extensions/;
// докато го няма, редът стои „пропуснато“ с причина, а не „наред“.
import fs from 'node:fs';
import path from 'node:path';

export const EXPECTED = {
  nutrition: 'Хранителни данни', sources: 'Източници и произход', prices: 'Валидност на цените', regions: 'Регионални връзки', substitutions: 'Замени',
};
const providers = new Map();
/** { id, title?, items(ctx) → [{ slug, ok, severity?, reason, expected?, actual?, edit? }] } – ok: false е непокрита рецепта; броят идва от списъка.
 *  Вместо списък може { skipped: причина } – когато няма какво да се проверява. */
export function registerCoverage(p) {
  if (!/^[a-z0-9-]+$/.test(p?.id ?? '') || typeof p.items !== 'function') throw new Error('registerCoverage: нужни са id и items(ctx)');
  if (providers.has(p.id)) throw new Error(`Покритието „${p.id}“ вече е регистрирано`);
  providers.set(p.id, p); return () => providers.delete(p.id);
}
const coverageCheck = (id, title) => ({
  id: `features-${id}`, module: 'features', title, scope: 'global',
  async run(ctx, emit) {
    const p = providers.get(id); if (!p) return { skipped: 'модулът още не е добавен; закача се с registerCoverage()' };
    const list = await p.items(ctx);
    if (!Array.isArray(list)) return { skipped: list?.skipped || 'модулът не даде списък' }; // неприложимо – с причина
    for (const x of list) if (!x.ok) emit({ code: `${id}-coverage`, severity: x.severity ?? 'info', certainty: 'proven', slug: x.slug ?? '', locus: x.locus, edit: x.edit, cause: `${title}: ${x.reason}`, evidence: x.evidence ?? x.reason, expected: x.expected ?? 'попълнени и проверени данни', actual: x.actual ?? 'няма' });
    ctx.metrics.coverage = { ...ctx.metrics.coverage, [id]: { ok: list.filter((x) => x.ok).length, all: list.length } };
    return { checked: list.length };
  },
});

export const checks = [
  ...Object.entries(EXPECTED).map(([id, title]) => coverageCheck(id, title)),
  {
    id: 'features-collections', module: 'features', title: 'Празни колекции', scope: 'global', needs: ['dist'],
    run(ctx, emit) {
      let n = 0;
      for (const l of ['bg', 'en']) {
        const base = path.join(ctx.distDir, l); if (!fs.existsSync(base)) continue;
        for (const f of fs.readdirSync(base).filter((x) => x.endsWith('.json'))) {
          n++; let j; try { j = JSON.parse(fs.readFileSync(path.join(base, f), 'utf8')); } catch (e) { emit({ code: 'collection-broken', severity: 'error', certainty: 'proven', lang: l, url: `/${l}/${f}`, cause: 'Файлът с данни не е валиден JSON', evidence: String(e.message).slice(0, 160), expected: 'валиден JSON', actual: 'не се чете' }); continue; }
          const empty = []; if (Array.isArray(j) ? !j.length : !Object.keys(j ?? {}).length) empty.push('целият файл'); else for (const [k, v] of Object.entries(j)) if (Array.isArray(v) && !v.length && isNaN(Number(k))) empty.push(k);
          if (empty.length) emit({ code: 'collection-empty', severity: 'warning', certainty: 'suspect', lang: l, url: `/${l}/${f}`, cause: 'Празна колекция в данните на сайта', evidence: `${f}: ${empty.slice(0, 8).join(', ')}`, expected: 'поне един запис или скрит раздел', actual: `${empty.length} празни` });
        }
      }
      // регистърът на кухните от администрацията: { cuisines: [{ id, bg, status, visible }], assignments: { рецепта: [id] } }
      const reg = ctx.json('_cuisines.json'), live = new Set(ctx.published().map((i) => i.slug)), used = new Set(Object.entries(reg?.assignments ?? {}).filter(([slug]) => live.has(slug)).flatMap(([, ids]) => ids));
      for (const c of reg?.cuisines ?? []) if (c.status === 'active' && c.visible) { n++; if (!used.has(c.id) && !ctx.published().some((i) => i.bg.cuisine === c.bg)) emit({ code: 'cuisine-empty', severity: 'info', certainty: 'proven', locus: c.id, edit: '/admin/cuisines', cause: `Кухнята „${c.bg}“ няма публикувани рецепти`, evidence: `_cuisines.json: ${c.id} е активна и видима`, expected: 'поне една рецепта или скрита кухня', actual: 'нито една' }); }
      return { checked: n };
    },
  },
  {
    id: 'features-tests', module: 'features', title: 'Статус на тестовете на функциите', scope: 'global', needs: [],
    run(ctx, emit) {
      const f = path.join(ctx.appDir, 'docs/roadmap/cooking-20/TASKS.json'); if (!fs.existsSync(f)) return { skipped: 'регистърът на задачите го няма в администрацията; проверява се от командния ред и в CI' };
      const { tasks } = JSON.parse(fs.readFileSync(f, 'utf8')), count = {};
      for (const t of tasks) { count[t.status] = (count[t.status] ?? 0) + 1; if (t.status !== 'VERIFIED_LOCAL') emit({ code: 'feature-status', severity: 'info', certainty: 'proven', locus: t.id, cause: `${t.id} ${t.title}: не е напълно проверена`, evidence: `статус ${t.status}; задължителни тестове: ${(t.tests ?? []).filter((x) => x.required).length}`, expected: 'VERIFIED_LOCAL', actual: `${t.status}${t.blocker ? ` – ${t.blocker}` : ''}` }); }
      ctx.metrics.features = count;
      return { checked: tasks.length };
    },
  },
];
