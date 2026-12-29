// Страницата „Какво имам в хладилника“. Продуктите са само в паметта на страницата; в браузъра се записват единствено при отметка „Запомни“.
// Никога не влизат в адреса и не се изпращат към сървъра.
import { hrefc, locale } from '../i18n/client';
import { tPantry } from '../i18n/features/pantry';
import { ingredientLine } from '../i18n/ingredients';
import type { KitchenIndex } from '../lib/kitchen/index-build';
import { addItems, DEFAULT_IGNORED, findRecipes, MAX_ITEMS, splitList, STAPLES, suggest, suggestions, translateItems, type Group, type Hit } from '../lib/kitchen/pantry';
import { fold } from '../lib/kitchen/words';
import { tSwap } from '../i18n/features/swap';
import { withSwaps } from '../lib/swap/index';
import { MAX_SERVINGS } from '../lib/shopping/entry';
import { addToList, recipeData } from '../lib/shopping/store-api';
import { confirmOn } from './confirm';
import { keepDel, keepGet, keepSet } from './keep';
import { loadKitchen } from './kitchen-data';
import { activeSwaps, swapsReady } from './swap-store';

const root = document.querySelector<HTMLElement>('[data-pantry]')!;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
const x = (k: Parameters<typeof tPantry>[1], p?: Record<string, string | number>) => tPantry(locale, k, p);
const form = $<HTMLFormElement>('[data-form]'), input = $<HTMLInputElement>('#pan-q'), listbox = $('#pan-list'), submit = $('[data-submit]'), chips = $('[data-chips]'), cards = $('[data-cards]');
const status = $('[data-status]'), undoBtn = $<HTMLButtonElement>('[data-undo]'), remember = $<HTMLInputElement>('[data-remember]'), missingSel = $<HTMLSelectElement>('[data-missing]'), timeSel = $<HTMLSelectElement>('[data-time]'), moreBtn = $('[data-more]'), message = $('[data-message]'), retry = $('[data-retry]');
const stapleBoxes = [...root.querySelectorAll<HTMLInputElement>('[data-staples] input')];
const quick = [...root.querySelectorAll<HTMLButtonElement>('[data-quick]')];
const PAGE = 12;

let items: string[] = [], editing = -1, shown = PAGE, ix: KitchenIndex | null = null, pool: ReturnType<typeof suggestions> = [], hits: Hit[] = [], undo: string[] | null = null;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string | false | null | undefined)[]) => { const n = Object.assign(document.createElement(tag), props) as HTMLElementTagNameMap[K]; n.append(...kids.filter((k): k is Node | string => !!k)); return n; };
const button = (text: string, on: () => void, cls = 'link-btn', label?: string) => { const b = el('button', { type: 'button', className: cls, textContent: text }); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', on); return b; };
const say = (t: string) => { status.textContent = t; };
const ignored = () => stapleBoxes.filter((b) => b.checked).map((b) => b.value);

// ---------- запис само по желание ----------
interface Saved { v: 1; l: 'bg' | 'en'; items: string[]; ignore: string[] }
function readSaved(): Saved | null {
  const v = keepGet<Saved>('pantry');
  if (!v || typeof v !== 'object' || v.v !== 1 || !Array.isArray(v.items)) return null;
  return { v: 1, l: v.l === 'en' ? 'en' : 'bg', items: addItems([], v.items.filter((s) => typeof s === 'string').map((s) => s.slice(0, 60))), ignore: Array.isArray(v.ignore) ? v.ignore.filter((k) => STAPLES.some((s) => s.k === k)) : [...DEFAULT_IGNORED] };
}
function save(): boolean { return !remember.checked || keepSet('pantry', undefined, { v: 1, l: locale, items, ignore: ignored() } satisfies Saved); }

// ---------- продукти ----------
function change(next: string[], text: string, canUndo = false): void {
  undo = canUndo ? items : null; undoBtn.hidden = !undo; items = next; shown = PAGE;
  say([text, save() ? '' : x('remember.fail'), retry.hidden ? '' : x('fail')].filter(Boolean).join(' ')); // при отказ на мрежата причината остава до „Опитай пак“
  paintChips(); paintResults();
}
function setEditing(i: number): void {
  editing = i; submit.textContent = x(i < 0 ? 'add' : 'save');
  chips.querySelectorAll('li').forEach((li, n) => li.classList.toggle('is-editing', n === i));
}
function paintChips(): void {
  $('[data-have]').hidden = !items.length;
  const have = new Set(items.map(fold));
  for (const b of quick) b.setAttribute('aria-pressed', String(have.has(fold(b.dataset.quick!))));
  chips.replaceChildren(...items.map((name, i) => el('li', {},
    button(name, () => { setEditing(i); input.value = name; close(); input.focus(); input.select(); say(x('editing', { name })); }, 'pan-name', x('edit', { name })),
    button('×', () => { setEditing(-1); change(items.filter((_, n) => n !== i), x('removed', { name }), true); const next = chips.querySelectorAll<HTMLElement>('.pan-del')[Math.min(i, items.length - 1)]; (next ?? input).focus(); }, 'pan-del', x('del', { name })))));
}
function add(text: string): void {
  const list = splitList(text);
  if (!list.length) { input.value = ''; close(); say(x('empty')); input.focus(); return; }
  const at = editing, keep = at >= 0 ? items.filter((_, i) => i !== at) : items, next = addItems(keep, list, at >= 0 ? at : keep.length);
  const fresh = next.filter((n) => !keep.includes(n));
  setEditing(-1); input.value = ''; close();
  if (!fresh.length) { if (at >= 0) change(next, x('dup'), true); else say(x(items.length >= MAX_ITEMS ? 'full' : 'dup')); } else change(next, x('added', { list: fresh.join(', ') }));
  input.focus();
}

// с едно докосване: добавя, а при второ маха; полето не взима фокус, за да не изскача клавиатурата на телефона
for (const b of quick) b.addEventListener('click', () => {
  const name = b.dataset.quick!, rest = items.filter((n) => fold(n) !== fold(name));
  setEditing(-1); input.value = ''; close();
  if (rest.length < items.length) change(rest, x('removed', { name }), true); else if (items.length >= MAX_ITEMS) say(x('full')); else change(addItems(items, [name]), x('added', { list: name }));
});

// ---------- автодовършване ----------
const hint = $('[data-suggest]');
let options: string[] = [], active = -1, before = ''; // before – вече написаното преди последния разделител
const choose = (name: string) => add(`${before}\n${name}`);
function close(): void { options = []; before = ''; hint.textContent = ''; active = -1; listbox.hidden = true; listbox.replaceChildren(); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
function mark(i: number): void {
  active = i; listbox.querySelectorAll('li').forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
  if (i < 0) input.removeAttribute('aria-activedescendant'); else { input.setAttribute('aria-activedescendant', `pan-o${i}`); listbox.children[i].scrollIntoView({ block: 'nearest' }); }
}
function openList(): void {
  const cut = input.value.search(/(?:[;\n]|,(?!\d))[^;\n,]*$/) + 1, q = input.value.slice(cut);
  options = ix ? suggest(pool, q, editing >= 0 ? items.filter((_, i) => i !== editing) : items, 8, locale === 'bg') : [];
  if (!options.length) { close(); return; }
  before = input.value.slice(0, cut);
  active = -1; input.removeAttribute('aria-activedescendant'); input.setAttribute('aria-expanded', 'true'); listbox.hidden = false;
  listbox.replaceChildren(...options.map((name, i) => { const li = el('li', { id: `pan-o${i}`, textContent: name }); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); li.addEventListener('pointerdown', (e) => e.preventDefault()); li.addEventListener('click', () => choose(name)); return li; }));
  hint.textContent = tPantry.n(locale, 'suggest.some', options.length);
}
input.addEventListener('input', openList);
input.addEventListener('blur', close);
input.addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text') ?? ''; if (/[;\n\r•]|,(?!\d)/.test(t)) { e.preventDefault(); add(`${input.value}\n${t}`); } });
input.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (listbox.hidden) openList(); if (!options.length) return; e.preventDefault(); const n = options.length; mark(e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1); }
  else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(options[active]); }
  else if (e.key === 'Escape') { if (!listbox.hidden) { e.preventDefault(); close(); } else if (editing >= 0) { setEditing(-1); input.value = ''; say(''); } }
});
form.addEventListener('submit', (e) => { e.preventDefault(); add(input.value); });

// ---------- резултати ----------
const duration = (m: number) => (m < 60 ? x('min', { n: m }) : m % 60 ? x('hourMin', { h: Math.floor(m / 60), n: m % 60 }) : x('hour', { h: m / 60 }));
// имена със запетая вътре („Pecorino Romano, настърган“) се делят с точка и запетая
const named = (l: Group[]) => { const n = l.map((g) => g.names[0]); return n.join(n.some((s) => s.includes(',')) ? '; ' : ', '); };
const line = (cls: string, label: string, list: Group[]) => list.length > 0 && el('p', { className: `pan-line ${cls}` }, el('span', { className: 'pan-label', textContent: `${label}: ` }), named(list));
function whyList(h: Hit): HTMLElement {
  const rows = [...h.found, ...h.unsure, ...h.missing].flatMap((g) => (g.why.length ? g.why.map((w) => x(`why.${w.how}`, { name: g.names.find((n) => fold(n) === fold(w.have)) ?? g.names[0], have: w.have })) : [x('why.no', { name: g.names.join(locale === 'bg' ? '“, „' : '”, “') })]));
  const score = [x('score', { yes: h.found.length, total: h.total }), h.skipped.length ? x('score.skip', { list: h.skipped.join(', ') }) : ''].filter(Boolean).join(' ');
  return el('ul', { className: 'pan-why' }, el('li', { textContent: score }), ...rows.map((t) => el('li', { textContent: t })), el('li', { textContent: x('why.amount') }));
}
let seq = 0;
/** Бутон, който отваря и затваря панел; make се вика при първото отваряне */
function toggle(text: string, label: string, make: () => HTMLElement): [HTMLButtonElement, HTMLElement] {
  const box = el('div', { id: `pan-p${++seq}`, hidden: true }), b = button(text, () => { if (!box.firstChild) box.append(make()); box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); }, 'btn small secondary', label);
  b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', box.id); return [b, box];
}
/** Избор на липсващите и порциите. Количествата са от самата рецепта и се смятат от оригинала. */
function sender(h: Hit): HTMLElement {
  const box = el('div', { className: 'pan-send' }), note = el('p', { className: 'muted small' }); note.setAttribute('role', 'status');
  const load = async () => {
    note.textContent = x('loading'); box.replaceChildren(note);
    let data; try { data = await recipeData(h.recipe.i); } catch { note.textContent = x('offline'); box.append(button(x('retry'), () => { void load(); }, 'btn small secondary')); return; }
    note.textContent = '';
    let servings = data.servings; const lines = [...(data.lines[locale] ?? data.lines.bg ?? [])];
    for (const s of activeSwaps(h.recipe.i)) if (!s.rest && lines[s.i]?.n === s.from[locale]) lines[s.i] = { n: s.to[locale], s: s.a !== undefined, ...(s.a !== undefined ? { a: (s.a * data.servings) / s.base, u: locale === 'bg' ? s.u : s.eu } : {}) };
    const rows = [...h.missing.map((g) => ({ g, on: true })), ...h.unsure.map((g) => ({ g, on: false }))].flatMap(({ g, on }) => g.pos.map((pos) => ({ pos, cb: el('input', { type: 'checkbox', className: 'ing-check', checked: on }), text: el('span'), on })));
    const out = el('output', { className: 'pan-portions' }), paint = () => { out.textContent = tPantry.n(locale, 'portions', servings); less.disabled = servings <= 1; more.disabled = servings >= MAX_SERVINGS; for (const r of rows) r.text.textContent = ingredientLine(locale, lines[r.pos], servings / data.servings); };
    const less = button('−', () => { servings--; paint(); }, 'round-btn', x('less')), more = button('+', () => { servings++; paint(); }, 'round-btn', x('morePortions'));
    const send = button(x('send'), async () => {
      const pick = rows.filter((r) => r.cb.checked).map((r) => r.pos);
      if (!pick.length) { note.textContent = x('nothing'); return; }
      send.disabled = true; const r = await addToList({ recipeId: h.recipe.i, servings, items: pick, source: 'pantry' }); send.disabled = false; send.focus({ preventScroll: true });
      const portions = tPantry.n(locale, 'portions', servings);
      if (!r.ok) { note.textContent = x(r.reason === 'storage' ? 'sendFail' : 'offline'); return; }
      note.replaceChildren(`${r.status === 'added' ? tPantry.n(locale, 'sent', pick.length, { portions }) : x('resent', { portions })} `, el('a', { href: hrefc('shopping'), textContent: x('open') })); confirmOn(send);
    }, 'btn small');
    const set = el('fieldset', {}, el('legend', { textContent: x('pick') }), ...rows.map((r) => el('label', { className: 'pan-tick' }, r.cb, el('span', {}, r.text, !r.on && el('small', { textContent: x('check') })))));
    box.replaceChildren(el('div', { className: 'scaler' }, less, out, more), set, send, note); out.setAttribute('aria-live', 'polite'); paint();
  };
  void load(); return box;
}
function card(h: Hit): HTMLLIElement {
  const r = h.recipe, swapped = activeSwaps(r.i), img = r.im && el('img', { src: r.im[0], width: r.im[1], height: r.im[2], alt: '', loading: 'lazy', decoding: 'async' });
  const [why, whyBox] = toggle(x('why'), x('why.for', { title: r.n }), () => whyList(h)), send = h.missing.length + h.unsure.length > 0 ? toggle(x(h.missing.length ? 'toList' : 'toList.some'), `${x(h.missing.length ? 'toList' : 'toList.some')}: ${r.n}`, () => sender(h)) : null;
  const li = el('li', { className: 'pan-card' }, img ? el('div', { className: 'pan-img' }, img) : null, el('div', { className: 'pan-body' },
    el('h3', {}, el('a', { href: r.u, textContent: r.n })), el('p', { className: 'muted small', textContent: `${r.c} · ${duration(r.m)}` }),
    el('p', { className: `pan-badge ${h.missing.length ? 'is-no' : h.unsure.length ? 'is-maybe' : 'is-yes'}`, textContent: h.missing.length ? tPantry.n(locale, 'badge.no', h.missing.length) : x(h.unsure.length ? 'badge.maybe' : 'badge.all') }),
    swapped.length ? el('p', { className: 'muted small', textContent: tSwap(locale, 'pantry', { list: swapped.map((s) => tSwap(locale, 'mine.item', { to: s.to[locale], from: s.from[locale] })).join(', ') }) }) : null,
    h.missing.length ? line('is-no', x('no'), h.missing) : el('p', { className: 'pan-line', textContent: x('allThere') }), line('is-maybe', x('maybe'), h.unsure), line('is-yes', x('yes'), h.found),
    el('div', { className: 'pan-actions' }, send?.[0], why), send?.[1], whyBox));
  li.dataset.id = r.i; li.dataset.no = String(h.missing.length); li.dataset.sure = String(h.found.length); return li;
}
function paintResults(): void {
  const lim = (s: HTMLSelectElement) => (s.value === '' ? undefined : Number(s.value)), o = { ignore: ignored(), maxMissing: lim(missingSel), maxMinutes: lim(timeSel) };
  hits = ix ? findRecipes(ix, items, o) : [];
  $('[data-filters]').hidden = !items.length;
  cards.replaceChildren(...hits.slice(0, shown).map(card)); moreBtn.hidden = hits.length <= shown; $('[data-order]').hidden = !hits.length;
  message.hidden = hits.length > 0 || !retry.hidden;
  if (hits.length || !retry.hidden) return;
  message.textContent = !items.length ? x('start') : !ix ? x('loading') : findRecipes(ix, items, { ignore: o.ignore }).length ? x('none.filter') : findRecipes(ix, items, { ignore: [] }).length ? x('none.ignored') : x('none');
}
moreBtn.addEventListener('click', () => { const from = shown; shown += PAGE; cards.append(...hits.slice(from, shown).map(card)); moreBtn.hidden = hits.length <= shown; cards.children[from]?.querySelector('a')?.focus(); });
for (const s of [missingSel, timeSel]) s.addEventListener('change', () => { shown = PAGE; paintResults(); });
for (const b of stapleBoxes) b.addEventListener('change', () => { shown = PAGE; if (!save()) say(x('remember.fail')); paintResults(); });
remember.addEventListener('change', () => { if (remember.checked) say(x(save() ? 'remember.on' : 'remember.fail')); else { keepDel('pantry'); say(x('remember.off')); } });
$('[data-reset]').addEventListener('click', () => { setEditing(-1); input.value = ''; change([], x('resetDone'), true); input.focus(); });
undoBtn.addEventListener('click', () => { if (undo) { setEditing(-1); change(undo, ''); input.focus(); } });

// Личните замени (F08) важат и тук: търси се новият продукт
let raw: KitchenIndex | null = null;
document.addEventListener('recipe:swapped', () => { if (raw) { ix = withSwaps(raw, locale, activeSwaps); paintResults(); } });
async function load(): Promise<void> {
  retry.hidden = true; paintResults();
  try { [raw] = await Promise.all([loadKitchen(), swapsReady]); ix = withSwaps(raw, locale, activeSwaps); pool = suggestions(ix); } catch { retry.hidden = false; message.hidden = true; say(x('fail')); return; }
  if (status.textContent!.includes(x('fail'))) say('');
  // запазеното на другия език се превежда по самите рецепти; без връзка остава, както е написано
  if (saved && saved.l !== locale && items.length) { try { const from = await fetch(`/${saved.l}/kitchen.json`).then((r) => (r.ok ? (r.json() as Promise<KitchenIndex>) : Promise.reject(new Error(String(r.status))))); items = translateItems(items, from, ix); save(); paintChips(); } catch { /* */ } }
  root.dataset.ready = ''; paintResults(); if (document.activeElement === input && input.value) openList();
}
retry.addEventListener('click', () => { void load(); });
const saved = readSaved();
// Firefox помни полетата при презареждане: състоянието е от записа, не от формата
remember.checked = !!saved; input.value = ''; missingSel.value = ''; timeSel.value = '';
for (const b of stapleBoxes) b.checked = (saved?.ignore ?? (DEFAULT_IGNORED as readonly string[])).includes(b.value as never);
if (saved) { items = saved.items; paintChips(); }
void load();
