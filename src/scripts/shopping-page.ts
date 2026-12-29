// Страницата „Списък за пазаруване“: „По рецепти“ и „Общо“ са два изгледа на едни и същи записи (src/scripts/shopping-local.ts).
// Всичко се смята от записите при показване; действията четат наново от браузъра, затова два раздела не си пречат.
import { hrefc, locale, tc } from '../i18n/client';
import { departmentName, tShop } from '../i18n/features/shopping';
import { againOf, asText, linesOf, manualRows, rowsOf, tick, titleOf, type Line, type Row } from '../lib/shopping/combine';
import { DEPARTMENTS } from '../lib/shopping/departments';
import { canScale, MAX_SERVINGS, withServings } from '../lib/shopping/entry';
import { EXTRA_MAX, idOf, oneLine, type Entry } from '../lib/shopping/merge';
import { format, pruneEdits } from '../lib/shopping/store-api';
import { revert } from '../lib/shopping/undo';
import { paintCounts } from './confirm';
import { unlinkGone } from './gone';
import { loadState, loadView, onListChange, saveView, updateState, type ListState, type ListView } from './shopping-local';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const x = (k: Parameters<typeof tShop>[1], p?: Record<string, string | number>) => tShop(locale, k, p);
const box = $('[data-list]'), totalBox = $('[data-total]'), rowsBox = $('[data-rows]'), hiddenBox = $<HTMLDetailsElement>('[data-hidden-rows]'), empty = $('[data-empty]');
const status = $('[data-status]'), undoBtn = $<HTMLButtonElement>('[data-undo]'), form = $<HTMLFormElement>('[data-manual]'), input = form.querySelector('input')!;
const translated = new Set((box.dataset.translated ?? '').split('|').filter(Boolean));
let view: ListView = loadView(), openRow = '', editing = '', undo: { before: ListState; after: ListState } | null = null;

type Kid = Node | string | false | null | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { data?: Record<string, string>; aria?: Record<string, string> } = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const { data, aria, ...rest } = props, n = Object.assign(document.createElement(tag), rest) as HTMLElementTagNameMap[K];
  Object.assign(n.dataset, data ?? {}); for (const [k, v] of Object.entries(aria ?? {})) n.setAttribute(`aria-${k}`, v);
  n.append(...kids.filter((k): k is Node | string => !!k)); return n;
}
/** Бутон с постоянен ключ: след ново изчертаване фокусът се връща на същото място */
const button = (key: string, text: string, on: () => void, cls = 'link-btn', aria?: Record<string, string>) => { const b = el('button', { type: 'button', className: cls, textContent: text, data: { f: key }, aria }); b.addEventListener('click', on); return b; };
// рецепта без английски превод води към българската страница
const urlOf = (slug: string) => (locale === 'bg' || translated.has(slug) ? hrefc('recipes', slug) : `/bg/recepti/${slug}/`);

// ---------- промени ----------
const sync = document.querySelector<HTMLElement>('[data-sync]'); // само при включен списък в профила
const store = sync && /(?:^|;\s*)mstate=[12]/.test(document.cookie) ? import('./shopping-store') : null;
const say = (t: string) => { status.textContent = t; };
const synced = (r: 'off' | 'failed' | { changed: boolean }) => {
  if (r === 'off') return;
  if (r === 'failed') { say(sync!.dataset.syncFail!); return; }
  if (status.textContent === sync!.dataset.syncFail) say(sync!.dataset.synced!);
  if (r.changed) render();
};
/** Прилага промяната върху най-новото състояние; message – какво е станало; canUndo – показва „Отмени“ */
function apply(fn: (s: ListState) => ListState, message = '', canUndo = false): void {
  const before = loadState(), saved = updateState((s) => { const n = fn(s); return { ...n, extra: pruneEdits(n, Date.now()) }; });
  undo = canUndo ? { before, after: loadState() } : null;
  undoBtn.hidden = !undo;
  say(saved ? message : [message, x('nostore')].filter(Boolean).join(' '));
  paintCounts('shopping'); render();
  store?.then((m) => m.syncSoon(synced)).catch(() => {});
}
const editEntry = (id: string, fn: (e: Entry) => Entry) => (s: ListState): ListState => ({ ...s, entries: s.entries.map((e) => (idOf(e) === id ? fn(e) : e)) });
const setTick = (on: boolean, which: (l: Line) => boolean) => apply((s) => ({ ...s, ...tick(s.entries, s.checked, on, which, Date.now()) }));
const setManual = (id: string, v: { t?: string; d?: 1; x?: 1 }) => (s: ListState): ListState => ({ ...s, extra: { ...s.extra, m: { ...s.extra.m, [id]: { ...v, at: Date.now() } } } });
const setEdit = (key: string, v: { t?: string; h?: 1 }) => (s: ListState): ListState => ({ ...s, extra: { ...s.extra, e: { ...s.extra.e, [key]: { ...v, at: Date.now() } } } });

// ---------- „По рецепти“ ----------
function checkRow(key: string, on: boolean, change: (on: boolean) => void, ...text: Kid[]): HTMLLabelElement {
  const cb = el('input', { type: 'checkbox', className: 'ing-check', checked: on, data: { f: key } });
  cb.addEventListener('change', () => change(cb.checked));
  return el('label', {}, cb, el('span', { className: 'ing-text' }, ...text));
}
const manualRow = (m: { id: string; t: string; d?: 1 }) => el('li', { className: 'shop-row' }, el('div', { className: 'shop-line' },
  checkRow(`m:${m.id}`, !!m.d, (on) => apply(setManual(m.id, { t: m.t, ...(on ? { d: 1 as const } : {}) })), m.t),
  button(`del:${m.id}`, x('manual.del'), () => apply(setManual(m.id, { x: 1 }), x('manual.deleted', { text: m.t }), true), 'link-btn', { label: `${x('manual.del')}: ${m.t}` })));

function recipeSection(e: Entry, checked: Set<string>): HTMLElement {
  const id = idOf(e), title = titleOf(e, locale), items = e.itemsByLang?.[locale] ?? e.items, again = againOf(e);
  const portions = tShop.n(locale, 'portions', e.servings), where = [e.label?.[locale] ?? e.label?.bg, again && x('again', { n: again })].filter(Boolean).join(', ');
  const step = (d: number, sign: string, name: 'less' | 'more') => { const b = button(`${name}:${id}`, sign, () => { const n = e.servings + d; apply(editEntry(id, (y) => withServings(y, y.servings + d, Date.now(), format)), `${title}: ${tShop.n(locale, 'portions', n)}`); }, 'round-btn', { label: x(name, { title }) }); b.disabled = e.servings + d < 1 || e.servings + d > MAX_SERVINGS; return b; };
  const ul = el('ul', { className: 'ing-list' }, ...linesOf(e, checked).map((l, i) => {
    const was = e.lines?.[i]?.was, q = l.got && !l.done && l.n !== undefined && l.got < l.n ? rowsOf([{ ...e, lines: e.lines && [e.lines[i]], raw: e.raw && [e.raw[i]], items: [e.items[i]], itemsByLang: undefined, got: { 0: l.got } }], new Set(), { v: 1, m: {}, e: {} }, locale)[0] : null;
    // отметките са по партида и място – не зависят от езика
    return el('li', {}, checkRow(l.id, l.done, (on) => setTick(on, (y) => y.id === l.id), items[i] ?? l.text[locale], was && el('small', { className: 'shop-more', textContent: x('swap', { name: was[locale] ?? was.bg }) }), q?.left && el('small', { className: 'shop-left', textContent: x('left', { got: q.got, left: q.left }) })));
  }));
  return el('section', { data: { batch: id } },
    el('h2', {}, el('a', { href: urlOf(e.slug), textContent: title })), where && el('p', { className: 'muted small', textContent: where }),
    canScale(e) ? el('div', { className: 'shop-scale' }, step(-1, '−', 'less'), el('p', { className: 'muted', textContent: portions }), step(1, '+', 'more')) : el('p', { className: 'muted', textContent: portions }),
    ul, button(`rm:${id}`, x('remove'), () => apply((s) => ({ ...s, entries: s.entries.filter((y) => idOf(y) !== id) }), x('removed', { title }), true), 'link-btn', { label: `${x('remove')}: ${title}` }));
}

// ---------- „Общо“ ----------
function totalRow(r: Row): HTMLLIElement {
  const isOpen = openRow === r.key, panel = `row-${rows.indexOf(r)}`;
  const more = button(`open:${r.key}`, '', () => { openRow = isOpen ? '' : r.key; editing = ''; render(); }, 'shop-toggle', { label: x('details', { name: r.name }), expanded: String(isOpen), controls: panel });
  const change = (on: boolean) => (r.manual ? apply(setManual(r.key.slice(2), { t: r.name, ...(on ? { d: 1 as const } : {}) })) : setTick(on, (l) => l.key === r.key));
  const from = [...new Set(r.parts.map((p) => p.title))].join(', ');
  const body = el('div', { className: 'shop-panel', id: panel, hidden: !isOpen });
  if (r.calc) body.append(el('p', { className: 'small', textContent: x('byRecipes', { text: r.calc }) }));
  if (r.parts.length) body.append(el('ul', { className: 'shop-parts' }, ...r.parts.map((p) => el('li', {}, el('a', { href: urlOf(p.slug), textContent: p.title }), [p.label, p.again && x('again', { n: p.again })].filter(Boolean).map((s) => ` (${s})`).join(''), `: ${p.text}`))));
  if (editing === r.key) {
    const id = `${panel}-e`, field = el('input', { type: 'text', id, value: r.manual || r.edited ? r.name : r.text, maxLength: 200, autocomplete: 'off', data: { f: `field:${r.key}` } }), f = el('form', { className: 'shop-add', noValidate: true }, el('label', { htmlFor: id, textContent: x('edit.label') }), field, el('button', { type: 'submit', className: 'btn small', textContent: x('edit.save') }), button(`cancel:${r.key}`, x('edit.cancel'), () => { editing = ''; render(`edit:${r.key}`); }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); const t = oneLine(field.value); if (!t) { field.focus(); say(x('manual.empty')); return; } editing = ''; apply(r.manual ? setManual(r.key.slice(2), { t, ...(r.done ? { d: 1 as const } : {}) }) : setEdit(r.key, { t }), x('edited'), true); render(`edit:${r.key}`); });
    f.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { editing = ''; render(`edit:${r.key}`); } });
    body.append(f);
  } else body.append(el('div', { className: 'shop-tools' },
    button(`edit:${r.key}`, x('edit'), () => { editing = r.key; render(`field:${r.key}`); }, 'link-btn', { label: `${x('edit')}: ${r.name}` }),
    r.edited && button(`reset:${r.key}`, x('edit.reset'), () => apply(setEdit(r.key, {}), x('reset'), true)),
    r.manual ? button(`del:${r.key}`, x('manual.del'), () => apply(setManual(r.key.slice(2), { x: 1 }), x('manual.deleted', { text: r.name }), true), 'link-btn', { label: `${x('manual.del')}: ${r.name}` })
      : button(`hide:${r.key}`, x('hide'), () => apply(setEdit(r.key, { h: 1, ...(r.edited ? { t: r.name } : {}) }), x('hidden', { name: r.name }), true), 'link-btn', { label: `${x('hide')}: ${r.name}` })));
  return el('li', { className: 'shop-row', data: { key: r.key } }, el('div', { className: 'shop-line' },
    checkRow(`t:${r.key}`, r.done, change, el('span', { className: 'shop-name', textContent: r.name }), r.qty && ' ', r.qty && el('span', { className: 'shop-qty', textContent: r.qty }), r.left && el('small', { className: 'shop-left', textContent: x('left', { got: r.got, left: r.left }) }), from && el('small', { className: 'shop-more', textContent: x('from', { title: from }) })), more), body);
}

// ---------- изчертаване ----------
let rows: Row[] = [];
function render(focus?: string): void {
  const key = focus ?? (document.activeElement as HTMLElement | null)?.dataset?.f, s = loadState(), manual = manualRows(s.extra), any = s.entries.length > 0 || manual.length > 0;
  rows = rowsOf(s.entries, s.checked, s.extra, locale);
  if (sync) sync.hidden = !any;
  empty.hidden = any; box.dataset.ready = '';
  box.hidden = view !== 'recipes'; totalBox.hidden = view !== 'total' || !any;
  for (const b of document.querySelectorAll<HTMLElement>('[data-view-btn]')) b.setAttribute('aria-pressed', String(b.dataset.viewBtn === view));
  for (const q of ['[data-copy-all]', '[data-share]', '[data-print-list]', '[data-clear]']) $<HTMLButtonElement>(q).disabled = !any;
  box.replaceChildren(); rowsBox.replaceChildren();
  if (view === 'recipes') {
    box.append(...s.entries.map((e) => recipeSection(e, s.checked)));
    if (manual.length) box.append(el('section', {}, el('h2', { textContent: x('manual.title') }), el('ul', { className: 'ing-list' }, ...manual.map(manualRow))));
  } else {
    const seen = rows.filter((r) => !r.hidden), hidden = rows.filter((r) => r.hidden);
    for (const d of DEPARTMENTS) { const list = seen.filter((r) => r.dept === d); if (list.length) rowsBox.append(el('section', { data: { dept: d } }, el('h2', { textContent: departmentName(locale, d) }), el('ul', { className: 'ing-list' }, ...list.map(totalRow)))); }
    hiddenBox.hidden = !hidden.length;
    hiddenBox.querySelector('ul')!.replaceChildren(...hidden.map((r) => el('li', {}, el('span', { textContent: r.text }), ' ', button(`show:${r.key}`, x('restore'), () => apply(setEdit(r.key, r.edited ? { t: r.name } : {}), x('restored', { name: r.name }), true), 'link-btn', { label: `${x('restore')}: ${r.name}` }))));
  }
  document.dispatchEvent(new Event('shopping:render'));
  if (key) { const same = [...document.querySelectorAll<HTMLElement>('main [data-f]')].find((n) => n.dataset.f === key && !(n as HTMLButtonElement).disabled); if (same) same.focus({ preventScroll: !focus }); else if (!undoBtn.hidden) undoBtn.focus({ preventScroll: true }); }
  // рецепта, спряна от публикуване: продуктите и името остават, връзката – не
  unlinkGone(box, 'h2 a'); unlinkGone(rowsBox, '.shop-parts a');
}

// ---------- бутони ----------
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-view-btn]')) b.addEventListener('click', () => { view = b.dataset.viewBtn as ListView; saveView(view); render(); });
function text(): string {
  if (view === 'total') return rows.some((r) => !r.done && !r.hidden) ? asText(tc('shopping.title'), rows, (d) => departmentName(locale, d)) : '';
  const s = loadState(), manual = manualRows(s.extra).map((m) => `• ${m.t}`);
  return [...s.entries.map((e) => `${titleOf(e, locale)}\n${(e.itemsByLang?.[locale] ?? e.items).map((i) => `• ${i}`).join('\n')}`), ...(manual.length ? [`${x('manual.title')}\n${manual.join('\n')}`] : [])].join('\n\n');
}
async function copy(done: string): Promise<void> {
  const t = text(); if (!t) { say(x('nothingLeft')); return; }
  try { await navigator.clipboard.writeText(t); say(done); } catch {
    const ta = el('textarea', { value: t, className: 'sr-only' }); document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* */ }
    ta.remove(); say(ok ? done : x('copyFail'));
  }
}
$('[data-copy-all]').addEventListener('click', () => { void copy(x('copied')); });
$('[data-share]').addEventListener('click', async () => {
  const t = text(); if (!t) { say(x('nothingLeft')); return; }
  if (!navigator.share) { await copy(x('copiedInstead')); return; }
  try { await navigator.share({ title: tc('shopping.title'), text: t }); say(x('shared')); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(x('copiedInstead')); }
});
$('[data-print-list]').addEventListener('click', () => window.print());
$('[data-clear]').addEventListener('click', () => {
  if (!confirm(x('confirmClear'))) return;
  const now = Date.now();
  apply((s) => ({ entries: [], checked: new Set(), extra: { v: 1, m: Object.fromEntries(Object.keys(s.extra.m).map((k) => [k, { x: 1 as const, at: now }])), e: Object.fromEntries(Object.keys(s.extra.e).map((k) => [k, { at: now }])) } }), x('cleared'), true);
});
undoBtn.addEventListener('click', () => { const u = undo; if (!u) return; apply((s) => revert(s, u.before, u.after, Date.now()), x('undone')); $('[data-view-btn][aria-pressed="true"]').focus({ preventScroll: true }); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = oneLine(input.value), have = manualRows(loadState().extra);
  if (!t) { say(x('manual.empty')); input.focus(); return; }
  if (have.length >= EXTRA_MAX) { say(x('manual.full')); return; }
  const same = have.find((m) => m.t.toLocaleLowerCase() === t.toLocaleLowerCase()); // същият текст втори път не прави втори ред, само го връща за купуване
  apply(setManual(same?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { t: same?.t ?? t }), x('manual.added', { text: t }));
  input.value = ''; input.focus();
});
onListChange(() => { view = loadView(); render(); paintCounts(); });
render();
store?.then((m) => m.syncShopping()).then(synced, () => synced('failed'));
