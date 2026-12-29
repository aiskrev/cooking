// „Хранителна стойност“ на страницата на рецептата: следва порциите и замените.
import { locale, intl } from '../i18n/client';
import { tNutri } from '../i18n/features/nutrition';
import { compute, KEYS, type Result } from '../lib/nutrition/engine';
import { approx, type Kind } from '../lib/nutrition/format';
import { applySwaps } from '../lib/nutrition/swapped';
import type { PageNutrition } from '../lib/nutrition/view';
import { el } from './el';
import { base, getServings, recipeId, root } from './recipe-state';
import { activeSwaps, swapsReady } from './swap-store';

const box = document.querySelector<HTMLDetailsElement>('[data-nutri]');
let data: PageNutrition | null = null;
try { data = JSON.parse(document.getElementById('nutrition-data')?.textContent || 'null'); } catch { /* без данни блокът остава скрит */ }
if (root && box && data) setup(box, box.querySelector<HTMLElement>('[data-nutri-body]')!, data);

function setup(box: HTMLDetailsElement, body: HTMLElement, data: PageNutrition): void {
  type K = Parameters<typeof tNutri>[1];
  const x = (k: K, p?: Record<string, string | number>) => tNutri(locale, k, p);
  const picked = () => {
    const bg: { n: string }[] = (() => { try { return JSON.parse(document.getElementById('ing-data')?.textContent || 'null')?.lines?.bg ?? []; } catch { return []; } })();
    // замяна за ред, който вече е друг продукт, не се прилага
    return activeSwaps(recipeId).filter((s) => !bg.length || bg[s.i]?.n === s.from.bg).map((s) => ({ i: s.i, to: s.to, a: s.a, rest: s.rest, label: s.to[locale] }));
  };
  const list = (title: string, items: Result['missing']) => (items.length
    ? [el('h3', { textContent: title }), el('ul', {}, ...items.map((m) => el('li', { textContent: `${m.n} – ${x(`why.${m.why}` as K)}` })))] : []);

  function paint(): void {
    const swaps = picked(), lines = applySwaps(data.lines, data.alt, swaps), n = getServings();
    const r = compute(lines, data.foods, n / base, n);
    const out: (Node | false)[] = [];
    box.dataset.status = r.status;
    if (r.status === 'ok') {
      const cell = (kind: Kind, v: number | null) => el('td', { textContent: v === null ? x('none') : approx(locale, kind, v) });
      const row = (key: string, label: K, kind: Kind, total: number | null, portion: number | null) =>
        el('tr', { data: { row: key } }, el('th', { scope: 'row', textContent: x(label) }), cell(kind, total), cell(kind, portion));
      const rows = KEYS.filter((k) => k !== 'sodium').map((k) => row(k, k, k === 'kcal' ? 'kcal' : 'gram', r.total[k], r.portion[k]));
      if (r.salt.state !== 'brine') rows.push(row('salt', 'salt', 'salt', r.salt.total, r.salt.portion), row('sodium', 'sodium', 'sodium', r.total.sodium, r.portion.sodium));
      const head = el('th', { scope: 'col', textContent: x('col.total') }); head.setAttribute('aria-label', x('col.total.label'));
      out.push(el('p', { textContent: `${x('lead')} ${tNutri.n(locale, 'portions', n)}` }),
        el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: x('col.what') }), head, el('th', { scope: 'col', textContent: x('col.portion') }))), el('tbody', {}, ...rows)),
        (r.salt.state === 'brine' || r.salt.total !== null) && el('p', { className: 'small muted', textContent: x(r.salt.state === 'brine' ? 'salt.brine' : r.salt.state === 'taste' ? 'salt.taste' : 'salt.note') }));
    } else {
      out.push(el('p', { className: 'panel-warn', textContent: x(r.status === 'none' ? 'empty' : 'unreliable') }), r.status === 'unreliable' && el('p', { textContent: x('unreliable.why') }));
    }
    out.push(...list(x('key'), r.missing.filter((m) => m.key)), ...list(x('other'), r.missing.filter((m) => !m.key)));
    const notes = [
      ...(r.frying.length ? [x('flag.frying')] : r.flags.includes('frying') ? [x('flag.frying.small')] : []),
      ...r.flags.filter((f) => f !== 'frying' && !(f === 'brine' && r.status === 'ok')).map((f) => x(`flag.${f}` as K)),
      ...(swaps.length ? [x('swapped')] : []),
    ];
    if (notes.length) out.push(el('ul', { className: 'panel-notes' }, ...notes.map((t) => el('li', { textContent: t }))));
    const date = data.sources[0] ? new Intl.DateTimeFormat(intl, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(data.sources[0].retrieved)) : '';
    if (data.sources.length) out.push(el('p', { className: 'small muted', data: { source: '' } },
      `${x('source', { list: data.sources.map((s) => `${s.name}, ${s.version}`).join('; '), date })} `, el('a', { href: data.sources[0].url, textContent: 'fdc.nal.usda.gov', rel: 'noopener' }), `. ${x(data.checked ? 'checked' : 'unchecked')}`));
    out.push(el('p', { className: 'small muted', textContent: x('medical') }));
    body.replaceChildren(...out.filter((n): n is Node => !!n));
  }
  box.hidden = false; paint();
  document.addEventListener('recipe:scaled', paint);
  document.addEventListener('recipe:swapped', paint);
  void swapsReady.then(paint);
}
