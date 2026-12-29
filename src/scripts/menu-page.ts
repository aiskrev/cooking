// Страницата „Седмично меню“. Правилата са в src/lib/menu/*; тук са само изгледът, бутоните и влаченето.
import { localeInfo, formatMinutes } from '../i18n';
import { hrefc, locale } from '../i18n/client';
import { tMenu } from '../i18n/features/menu';
import { tPlan } from '../i18n/features/plan';
import { departmentName } from '../i18n/features/shopping';
import { estimate, parseMoney, readStore, type Currency, type Estimate } from '../lib/cost/index';
import { needsOf } from '../lib/cost/needs';
import { findRecipes } from '../lib/kitchen/pantry';
import { addDays, dateText, isoWeek, today, weekDays, weekStart } from '../lib/menu/dates';
import { generate, mergeFilled, type Failure, type Rules } from '../lib/menu/generate';
import { MEALS, changedSinceSent, cookings, copy, isLeftover, keyOf, leftover, move, parseKey, put, remove, setPeople, swap, toggleLock, wasSent, type Change, type Meal, type Menu } from '../lib/menu/model';
import { batches, markSent } from '../lib/menu/send';
import { parse } from '../lib/search/parse';
import { chipLabel } from '../lib/search/describe';
import { DEPARTMENTS } from '../lib/shopping/departments';
import { rowsOf } from '../lib/shopping/combine';
import { makeEntry } from '../lib/shopping/entry';
import { idOf, type Entry } from '../lib/shopping/merge';
import { format, recipeData, removeFromList, replaceSource } from '../lib/shopping/store-api';
import { forShopping } from '../lib/swap/index';
import { api, getMe, localFavorites } from './account';
import { keepGet, onKeepChange } from './keep';
import { loadKitchen, byId, type KitchenIndex, type KitchenRecipe } from './kitchen-data';
import { loadSearch } from './search-data';
import { loadEntries } from './shopping-local';
import { activeSwaps, swapsReady } from './swap-store';
import { loadMenu, onMenuChange, saveMenu } from './menu-store';

const x = (k: Parameters<typeof tMenu>[1], p?: Record<string, string | number>) => tMenu(locale, k, p);
const intl = localeInfo[locale].intl;
const root = document.querySelector<HTMLElement>('[data-mn]')!;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
type Props = Record<string, unknown>;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string | false | null | undefined)[]) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) { if (k.includes('-')) n.setAttribute(k, v === true ? '' : String(v)); else (n as any)[k] = v; }
  n.append(...kids.filter((k): k is Node | string => !!k));
  return n;
};
const button = (focus: string, text: string, on: () => void, cls = 'btn small secondary', label?: string) => { const b = el('button', { type: 'button', className: cls, textContent: text, 'data-mn-f': focus, 'aria-label': label }); b.addEventListener('click', on); return b; };

let { menu, damaged } = loadMenu();
let from = weekStart(today(), menu.start), view: 'week' | 'day' = 'week', day = today(), openKey = '', listOpen = false, ix: KitchenIndex | null = null, recipes = new Map<string, KitchenRecipe>();
const history: Menu[] = [];
const dates = () => weekDays(from);
const meals = (): Meal[] => MEALS.filter((m) => m !== 'extra' || menu.extra || dates().some((d) => menu.slots[keyOf(d, 'extra')]));
const dayName = (d: string) => dateText(d, intl);
const slotName = (key: string) => { const p = parseKey(key)!; return x('slot.name', { day: dayName(p.date), meal: x(`meal.${p.meal}`) }); };
const titleOf = (id: string) => recipes.get(id)?.n ?? (ix ? x('missing.recipe') : '…');
const say = (t: string, undo = false) => { $('[data-mn-status]').textContent = t; $('[data-mn-undo]').hidden = !undo || !history.length; };

/** Всяка промяна минава оттук: запис, история за отмяна, изглед и съобщение */
function commit(next: Menu, message: string, focus?: string): void {
  history.push(menu); if (history.length > 30) history.shift();
  menu = next; const saved = saveMenu(menu);
  render(focus); say(saved ? message : `${message} ${x('save.fail')}`, true);
}
function apply(change: Change, message: string, focus?: string): boolean {
  if (!change.ok) { say(x(`no.${change.reason}`)); return false; }
  commit(change.menu, message, focus); return true;
}

// ---------- позиции ----------
function slotNode(key: string): HTMLElement {
  const p = parseKey(key)!, v = menu.slots[key], name = slotName(key);
  const li = el('li', { className: 'mn-slot', 'data-mn-slot': key }, el('h4', { textContent: x(`meal.${p.meal}`) }));
  li.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('text/x-menu-slot')) { e.preventDefault(); li.classList.add('is-over'); } });
  li.addEventListener('dragleave', () => li.classList.remove('is-over'));
  li.addEventListener('drop', (e) => {
    const src = e.dataTransfer?.getData('text/x-menu-slot'); li.classList.remove('is-over'); if (!src || !menu.slots[src]) return; e.preventDefault();
    const title = titleOf(menu.slots[src].r);
    if (menu.slots[key]) apply(swap(menu, src, key), x('say.swapped', { a: title, b: titleOf(menu.slots[key].r) }), `choose:${key}`);
    else apply(move(menu, src, key), x('say.moved', { title, slot: name }), `choose:${key}`);
  });
  if (!v) {
    li.classList.add('is-empty');
    li.append(button(`choose:${key}`, x('choose'), () => openPicker(key), 'mn-add', x('choose.of', { slot: name })));
    return li;
  }
  const r = recipes.get(v.r), title = titleOf(v.r), left = isLeftover(menu, key);
  if (!v.lock) { li.draggable = true; li.addEventListener('dragstart', (e) => { e.dataTransfer!.setData('text/x-menu-slot', key); e.dataTransfer!.effectAllowed = 'move'; }); }
  li.append(el('p', { className: 'mn-title' }, r ? el('a', { href: r.u, textContent: title }) : title));
  const cook = cookings(menu, [p.date]).find((c) => c.key === key);
  const stepper = (d: number, name2: 'less' | 'more') => { const b = button(`${name2}:${key}`, d < 0 ? '−' : '+', () => apply(setPeople(menu, key, v.n + d), x('say.people', { slot: name, n: v.n + d }), `${name2}:${key}`), 'round-btn', x(`people.${name2}`, { slot: name })); b.disabled = !!v.lock || v.n + d < 1 || v.n + d > 24; return b; };
  li.append(el('div', { className: 'mn-people-row', role: 'group', 'aria-label': x('people.of', { slot: name }) }, el('span', { textContent: `${x('people')}:` }), stepper(-1, 'less'), el('output', { textContent: String(v.n) }), stepper(1, 'more')));
  if (left) li.append(el('p', { className: 'mn-note', textContent: x('left.from', { slot: slotName(v.from!) }) }));
  else if (v.from) li.append(el('p', { className: 'mn-note mn-warn', textContent: x('left.orphan') }));
  if (cook?.extra.length) li.append(el('p', { className: 'mn-note', textContent: x('left.cook', { n: cook.portions, m: cook.portions - v.n }) }));
  if (v.lock) li.append(el('p', { className: 'mn-note mn-lock', textContent: x('locked') }));

  const select = el('select', { 'data-mn-f': `target:${key}`, 'data-mn-target': true }, ...dates().flatMap((d) => meals().map((m) => keyOf(d, m))).filter((k) => k !== key).map((k) => el('option', { value: k, textContent: `${slotName(k)}${menu.slots[k] ? ` – ${titleOf(menu.slots[k].r)}` : ''}` })));
  const act = (name2: 'move' | 'copy' | 'swap' | 'leftover') => button(`${name2}:${key}`, x(name2), () => {
    const to = select.value; openKey = '';
    const msg = name2 === 'swap' && menu.slots[to] ? x('say.swapped', { a: title, b: titleOf(menu.slots[to].r) }) : name2 === 'copy' ? x('say.copied', { title, slot: slotName(to) }) : name2 === 'leftover' ? x('say.left', { title, slot: slotName(to) }) : x('say.moved', { title, slot: slotName(to) });
    const change = (name2 === 'move' ? move : name2 === 'copy' ? copy : name2 === 'swap' ? swap : leftover)(menu, key, to);
    // преместеното може да е извън изгледа на деня: фокусът отива при новото място
    if (!change.ok) openKey = key;
    else if (view === 'day') day = parseKey(to)!.date;
    apply(change, msg, `actions:${to}`);
  });
  const more = el('details', { className: 'mn-more', open: openKey === key },
    el('summary', { textContent: x('actions'), 'data-mn-f': `actions:${key}`, 'aria-label': x('actions.of', { title, slot: name }) }),
    el('label', {}, x('target'), select),
    el('p', { className: 'muted small', textContent: x('target.hint') }),
    el('div', { className: 'mn-acts' }, act('move'), act('copy'), act('swap'), !left && act('leftover'),
      button(`lock:${key}`, x(v.lock ? 'unlock' : 'lock'), () => { openKey = key; apply(toggleLock(menu, key), x(v.lock ? 'say.unlocked' : 'say.locked', { title }), `lock:${key}`); }),
      button(`change:${key}`, x('change'), () => (v.lock ? say(x('no.locked')) : openPicker(key))),
      button(`remove:${key}`, x('remove'), () => { openKey = ''; apply(remove(menu, key), x('say.removed', { title }), `choose:${key}`); })));
  more.addEventListener('toggle', () => { if (more.open) openKey = key; else if (openKey === key) openKey = ''; });
  li.append(more);
  return li;
}

function render(focus?: string): void {
  const active = focus ?? (document.activeElement as HTMLElement | null)?.dataset?.mnF, all = dates();
  if (!all.includes(day)) day = all.includes(today()) ? today() : from;
  $('[data-mn-week]').textContent = x('week.of', { from: dateText(from, intl, { day: 'numeric', month: 'long' }), to: dateText(all[6], intl, { day: 'numeric', month: 'long', year: 'numeric' }) });
  $<HTMLSelectElement>('[data-mn-start]').value = String(menu.start);
  root.querySelectorAll<HTMLElement>('[data-mn-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mnView === view)));
  $('[data-mn-daywrap]').hidden = view !== 'day';
  $<HTMLSelectElement>('[data-mn-day]').replaceChildren(...all.map((d) => el('option', { value: d, textContent: dayName(d) })));
  $<HTMLSelectElement>('[data-mn-day]').value = day;
  root.querySelectorAll<HTMLInputElement>('[data-mn-default]').forEach((i) => { i.value = String(menu.people[i.dataset.mnDefault as Meal]); });
  $<HTMLInputElement>('[data-mn-extra]').checked = !!menu.extra;
  root.querySelectorAll<HTMLElement>('[data-mn-pm="extra"]').forEach((n) => { n.hidden = !meals().includes('extra'); });
  const days = $('[data-mn-days]');
  days.classList.toggle('is-day', view === 'day');
  days.replaceChildren(...(view === 'day' ? [day] : all).map((d) => el('section', { className: 'mn-day', 'data-mn-date': d },
    el('h3', {}, dayName(d), d === today() && el('span', { className: 'mn-today', textContent: ` · ${x('today')}` })),
    el('ul', {}, ...meals().map((m) => slotNode(keyOf(d, m)))),
    cookings(menu, [d]).length > 0 && el('a', { className: 'mn-plan', href: `${hrefc('plan')}#day=${d}`, textContent: tPlan(locale, 'link.menu'), 'aria-label': `${tPlan(locale, 'link.menu')}: ${dayName(d)}` }))));
  const has = cookings(menu, all).length > 0, sent = wasSent(menu, all), changed = changedSinceSent(menu, all);
  $<HTMLButtonElement>('[data-mn-send]').disabled = !has && !sent;
  $('[data-mn-send]').textContent = x(changed ? 'resend' : 'send');
  $('[data-mn-changed]').hidden = !changed;
  paintSheet();
  void paintSum();
  if (active) { const n = root.querySelector<HTMLElement>(`[data-mn-f="${CSS.escape(active)}"]`); if (n?.tagName !== 'SUMMARY') n?.closest('details')?.setAttribute('open', ''); if (n && !(n as HTMLButtonElement).disabled) n.focus({ preventScroll: true }); }
}

// ---------- общ списък и цена ----------
async function entriesFor(list: readonly { r: string; portions: number }[]): Promise<Entry[]> {
  await swapsReady;
  const known = list.filter((c) => recipes.has(c.r)), data = await Promise.all(known.map((c) => recipeData(c.r)));
  return data.map((d, i) => {
    const swaps = new Map(forShopping(activeSwaps(d.id), known[i].portions, d.lines.bg).map((s) => [s.i, s]));
    const items = (d.lines.bg ?? d.lines.en ?? []).map((_, n) => swaps.get(n) ?? n);
    return makeEntry(d, { servings: known[i].portions, items, id: `w${i}` }, Date.now(), format);
  });
}
const prices = () => readStore(keepGet('prices')).store;
const money = (cents: number, cur: Currency) => new Intl.NumberFormat(intl, { style: 'currency', currency: cur }).format(cents / 100);
const missingText = (e: Estimate) => `${e.missing.slice(0, 6).map((l) => `${l.name} (${x(`why.${l.status as 'noprice'}`)})`).join(', ')}${e.missing.length > 6 ? ` ${x('cost.more')}` : ''}`;
let painting = 0, listText: HTMLElement[] = [];
async function paintSum(): Promise<void> {
  const my = ++painting, box = $('[data-mn-listbox]'), costBox = $('[data-mn-cost]'), toggle = $('[data-mn-list]');
  toggle.setAttribute('aria-expanded', String(listOpen)); toggle.textContent = x(listOpen ? 'sum.hide' : 'sum.show'); box.hidden = !listOpen;
  if (!ix) return;
  const list = cookings(menu, dates());
  let entries: Entry[];
  try { entries = await entriesFor(list); } catch { if (my === painting) { listText = []; box.replaceChildren(el('p', { textContent: x('fail') })); costBox.hidden = true; } return; }
  if (my !== painting) return;
  const rows = rowsOf(entries, new Set(), { v: 1, m: {}, e: {} }, locale).filter((r) => !r.hidden);
  listText = DEPARTMENTS.flatMap((d) => { const mine = rows.filter((r) => r.dept === d); return mine.length ? [el('h3', { textContent: departmentName(locale, d) }), el('ul', { className: 'mn-ingredients' }, ...mine.map((r) => el('li', { textContent: r.text })))] : []; });
  if (!rows.length) listText = [el('p', { textContent: x('sum.empty') })];
  box.replaceChildren(...listText.map((n) => n.cloneNode(true)));
  costBox.hidden = !entries.length;
  if (!entries.length) return;
  const store = prices(), e = estimate(needsOf(entries, locale), store, today());
  costBox.dataset.mnComplete = String(e.complete);
  $('[data-mn-costtext]').textContent = !Object.keys(store.prices).length ? x('cost.none')
    : e.sums.length > 1 ? x('cost.mixed')
    : e.complete ? x('cost.ok', { used: money(e.sums[0].used, e.sums[0].cur), buy: money(e.sums[0].buy, e.sums[0].cur) })
    : x('cost.partial', { list: missingText(e) });
}

// ---------- за печат ----------
function paintSheet(withList = false): void {
  const all = dates(), sheet = $('[data-mn-sheet]');
  sheet.replaceChildren(el('h2', { textContent: x('print.title', { from: dateText(from, intl, { day: 'numeric', month: 'long' }), to: dateText(all[6], intl, { day: 'numeric', month: 'long', year: 'numeric' }) }) }),
    ...all.flatMap((d) => {
      const items = meals().map((m) => keyOf(d, m)).filter((k) => menu.slots[k]);
      return items.length ? [el('section', {}, el('h3', { textContent: dayName(d) }), el('ul', {}, ...items.map((k) => {
        const v = menu.slots[k], r = recipes.get(v.r), url = r ? new URL(r.u, location.origin).href : '', cook = cookings(menu, [d]).find((c) => c.key === k);
        return el('li', {}, `${x(`meal.${parseKey(k)!.meal}`)}: `, r ? el('a', { href: url, textContent: r.n }) : titleOf(v.r),
          ` — ${x('print.portions', { n: cook ? cook.portions : v.n })}${isLeftover(menu, k) ? ` (${x('left.from', { slot: slotName(v.from!) })})` : ''}`, url && el('span', { className: 'mn-url', textContent: url }));
      })))] : [];
    }), ...(withList && listText.length ? [el('h2', { textContent: x('sum.title') }), ...listText.map((n) => n.cloneNode(true) as HTMLElement)] : []));
}
async function print(): Promise<void> {
  await paintSum(); paintSheet(true); window.print();
}

// ---------- към списъка за пазаруване ----------
let sending = false;
async function send(): Promise<void> {
  if (sending) return;
  sending = true;
  try { await sendNow(); } finally { sending = false; }
}
async function sendNow(): Promise<void> {
  const sent = menu; // изпраща се това меню; промяна, направена междувременно, се брои за неизпратена
  const out = $('[data-mn-sendout]'), all = dates(), listed = new Set(loadEntries().map(idOf));
  if (!ix) return void (out.textContent = x('send.fail'));
  const plan = batches(sent, all, listed), label = (key: string) => {
    const p = parseKey(key)!, one = (l: 'bg' | 'en') => tMenu(l, 'slot.name', { day: dateText(p.date, localeInfo[l].intl, { weekday: 'long', day: 'numeric', month: 'long' }), meal: tMenu(l, `meal.${p.meal}`) });
    return { bg: one('bg'), en: one('en') };
  };
  let ok = true, count = 0;
  for (const w of plan) {
    const items = w.items.filter((c) => recipes.has(c.r));
    const r = await replaceSource('menu', w.week, items.map((c) => ({ recipeId: c.r, servings: c.portions, sourceKey: `${w.week}:${c.key}`, label: label(c.key) })));
    ok &&= r.ok; count += items.length;
    // същото ястие от графика за готвене не остава втори път в списъка
    if (r.ok) for (const c of items) removeFromList(`plan:${c.date}:${c.r}`);
  }
  if (ok) { menu = { ...menu, sent: markSent(sent, all).sent }; saveMenu(menu); render(); }
  out.textContent = x(!ok ? 'send.fail' : count ? 'sent' : 'sent.removed');
}

// ---------- избор на рецепта ----------
const picker = $<HTMLDialogElement>('[data-mn-picker]'), q = $<HTMLInputElement>('[data-mn-q]'), fav = $<HTMLInputElement>('[data-mn-fav]');
let target = '', asked = 0, opener = '';
async function favorites(): Promise<Set<string>> {
  if ((await getMe()).user) { try { return new Set((await api<{ favorites: { slug: string }[] }>('/api/account/favorites')).favorites.map((f) => f.slug)); } catch { /* остават тези от браузъра */ } }
  return new Set(localFavorites());
}
async function paintPicks(): Promise<void> {
  const my = ++asked, list = $('[data-mn-picks]'), msg = $('[data-mn-pickmsg]'), text = q.value.trim();
  if (!text && !fav.checked) { list.replaceChildren(); msg.textContent = x('pick.start'); return; }
  msg.textContent = x('loading');
  let found: { r: KitchenRecipe; sure: boolean }[];
  try {
    const data = await loadSearch((b) => b), p = parse(text, { locale, cuisines: data.index.cuisines, vocab: data.vocab, mode: 'smart' });
    const mine = fav.checked ? await favorites() : null;
    let hits = text && !p.plain ? data.matcher.search(p).map((h) => ({ r: h.r, sure: h.v.sure })) : data.kitchen.recipes.map((r) => ({ r, sure: true }));
    const words = (p.plain ? text : p.text ?? '').toLocaleLowerCase(intl).split(/\s+/).filter(Boolean);
    found = hits.filter((h) => (!mine || mine.has(h.r.i)) && words.every((w) => h.r.n.toLocaleLowerCase(intl).includes(w)));
  } catch { if (my === asked) msg.textContent = x('fail'); return; }
  if (my !== asked) return;
  msg.textContent = found.length ? '' : x('pick.none');
  list.replaceChildren(...found.slice(0, 20).map(({ r, sure }) => el('li', {}, button(`pick:${r.i}`, r.n, () => choose(r.i), 'mn-pick'), el('span', { className: 'muted small', textContent: [r.c, formatMinutes(locale, r.m), sure ? '' : x('pick.doubt')].filter(Boolean).join(' · ') }))));
}
function choose(id: string): void {
  const change = put(menu, target, id, menu.slots[target]?.n, true);
  opener = `actions:${target}`;
  picker.close();
  apply(change, x('say.added', { title: titleOf(id), slot: slotName(target) }), opener);
}
function openPicker(key: string): void {
  target = key; opener = (document.activeElement as HTMLElement | null)?.dataset.mnF ?? `choose:${key}`;
  $('[data-mn-pickslot]').textContent = slotName(key);
  picker.showModal(); q.focus(); void paintPicks();
}
let typing: number | undefined;
q.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(() => void paintPicks(), 200); });
fav.addEventListener('change', () => void paintPicks());
$('[data-mn-close]').addEventListener('click', () => picker.close());
picker.addEventListener('close', () => root.querySelector<HTMLElement>(`[data-mn-f="${CSS.escape(opener)}"]`)?.focus({ preventScroll: true }));

// ---------- попълване ----------
const form = $<HTMLFormElement>('[data-mn-genform]'), genOut = $('[data-mn-genout]');
const field = <T extends HTMLInputElement | HTMLSelectElement>(n: string) => form.elements.namedItem(n) as T;
const pantrySaved = () => { const v = keepGet<{ items?: string[]; ignore?: string[] }>('pantry'); return v && Array.isArray(v.items) && v.items.length ? { items: v.items.filter((s) => typeof s === 'string'), ignore: Array.isArray(v.ignore) ? v.ignore : undefined } : null; };
field<HTMLInputElement>('pantry').addEventListener('change', () => { const on = field<HTMLInputElement>('pantry').checked; $('[data-mn-pantryopts]').hidden = !on; $('[data-mn-pantrynone]').hidden = !!pantrySaved(); });
let filling = false;
async function fill(e: Event): Promise<void> {
  e.preventDefault();
  if (filling) return; // второ натискане не пуска втори подбор
  filling = true;
  try { await pick(); } finally { filling = false; }
}
async function pick(): Promise<void> {
  const days = dates(), was = menu;
  const lines = (...t: string[]) => genOut.replaceChildren(...t.filter(Boolean).map((s) => el('p', { textContent: s })));
  const chosenMeals = MEALS.filter((m) => meals().includes(m) && form.querySelector<HTMLInputElement>(`input[name="meal"][value="${m}"]`)!.checked);
  const free = days.flatMap((d) => chosenMeals.map((m) => keyOf(d, m))).filter((k) => !menu.slots[k]);
  if (!free.length) return lines(x('gen.nothing'));
  lines(x('loading'));
  let data: Awaited<ReturnType<typeof loadSearch>>;
  try { data = await loadSearch((b) => b); } catch { return lines(x('fail')); }
  const p = parse(field('pref').value, { locale, cuisines: data.index.cuisines, vocab: data.vocab, mode: 'smart' });
  // непрочетена дума може да е изключен продукт: тогава нищо не се избира
  const unread = p.plain ? field('pref').value.trim() : p.text;
  if (unread) return lines(x('gen.unread', { word: unread }));
  const read = p.chips.filter((c) => c.kind !== 'text').map((c) => chipLabel(locale, c, p, data.index.cuisines)).join(', ');
  const sure = (c: Parameters<typeof data.matcher.search>[0]) => new Set(data.matcher.search(c).filter((h) => h.v.sure).map((h) => h.r.i));
  const { maxMinutes, ...rest } = p, limit = Math.min(maxMinutes ?? Infinity, Number(field('time').value) || Infinity);
  const rules: Rules = {
    recipes: data.kitchen.recipes.map((r) => ({ id: r.i, dish: r.f.dish, minutes: r.m })),
    ...(p.exclude?.length || p.diet ? { safe: sure({ exclude: p.exclude, diet: p.diet }) } : {}),
    ...(read ? { wanted: sure(rest) } : {}),
    ...(Number.isFinite(limit) ? { maxMinutes: limit } : {}),
  };
  if (field<HTMLInputElement>('pantry').checked) {
    const have = pantrySaved();
    if (!have) { $('[data-mn-pantrynone]').hidden = false; return lines(x('gen.pantry.none')); }
    rules.pantry = new Set(findRecipes(data.kitchen, have.items, { ignore: have.ignore, maxMissing: Number(field('miss').value) }).map((h) => h.recipe.i));
  }
  const budgetText = field('budget').value.trim();
  if (budgetText) {
    const budget = parseMoney(budgetText), store = prices(), no = (why: string) => lines(x('gen.budget.no', { why }));
    if (budget === null) return no(x('why.parse'));
    if (!Object.keys(store.prices).length) return no(x('why.noprice.all'));
    const cache = new Map<string, Promise<Entry[]>>();
    const entry = (c: { id: string; portions: number }) => { const k = `${c.id}:${c.portions}`; let v = cache.get(k); if (!v) cache.set(k, (v = entriesFor([{ r: c.id, portions: c.portions }]))); return v; };
    const sumOf = async (list: readonly { id: string; portions: number }[]) => estimate(needsOf((await Promise.all(list.map(entry))).flat().map((en, i) => ({ ...en, id: `b${i}` })), locale), store, today());
    const now = cookings(was, days).map((c) => ({ id: c.r, portions: c.portions }));
    if (now.length) { const s = await sumOf(now); if (!s.complete) return no(s.sums.length > 1 ? x('why.mixed') : x('why.current', { list: missingText(s) })); }
    rules.fits = async (id, portions, chosen) => { const s = await sumOf([...chosen, { id, portions }]); return s.complete && s.sums[0].buy <= budget; };
  }
  let result;
  try { result = await generate(was, days, chosenMeals, field('extraDish').value, rules, Date.now()); } catch { return lines(x('fail')); }
  const why = new Map<string, Set<Meal>>();
  for (const f of result.failed as Failure[]) why.set(f.stage, (why.get(f.stage) ?? new Set()).add(parseKey(f.key)!.meal));
  const got = mergeFilled(menu, result, days), part = result.failed.length || got.filled.length < result.filled.length;
  if (got.filled.length) commit(got.menu, x(part ? 'gen.part' : 'gen.done'));
  lines(x(!got.filled.length ? 'gen.zero' : part ? 'gen.part' : 'gen.done'), read ? x('gen.read', { list: read }) : '',
    ...[...why].map(([stage, m]) => x(`stage.${stage as Failure['stage']}`, { meals: [...m].map((v) => x(`meal.${v}`)).join(', '), list: read })),
    p.exclude?.length || p.diet ? x('gen.allergy') : '');
}
form.addEventListener('submit', (e) => void fill(e));

// ---------- управление ----------
const go = (start: string) => { from = start; openKey = ''; $('[data-mn-genout]').replaceChildren(); $('[data-mn-sendout]').textContent = ''; say(''); render(); };
$('[data-mn-prev]').addEventListener('click', () => go(addDays(from, -7)));
$('[data-mn-next]').addEventListener('click', () => go(addDays(from, 7)));
$('[data-mn-this]').addEventListener('click', () => { day = today(); go(weekStart(today(), menu.start)); });
$<HTMLSelectElement>('[data-mn-start]').addEventListener('change', (e) => { menu = { ...menu, start: Number((e.target as HTMLSelectElement).value) }; saveMenu(menu); go(weekStart(day, menu.start)); });
root.querySelectorAll<HTMLElement>('[data-mn-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.mnView as 'week'; render(); }));
$<HTMLSelectElement>('[data-mn-day]').addEventListener('change', (e) => { day = (e.target as HTMLSelectElement).value; render(); });
root.querySelectorAll<HTMLInputElement>('[data-mn-default]').forEach((i) => i.addEventListener('change', () => {
  const n = Math.round(Number(i.value)), m = i.dataset.mnDefault as Meal;
  if (n >= 1 && n <= 24) { menu = { ...menu, people: { ...menu.people, [m]: n } }; saveMenu(menu); }
  i.value = String(menu.people[m]);
}));
$<HTMLInputElement>('[data-mn-extra]').addEventListener('change', (e) => { menu = { ...menu, extra: (e.target as HTMLInputElement).checked ? 1 : 0 }; saveMenu(menu); render(); });
$('[data-mn-undo]').addEventListener('click', () => { const prev = history.pop(); if (!prev) return; menu = { ...prev, sent: menu.sent }; saveMenu(menu); render(); say(x('say.undone'), true); });
$('[data-mn-list]').addEventListener('click', () => { listOpen = !listOpen; void paintSum(); });
$('[data-mn-print]').addEventListener('click', () => void print());
$('[data-mn-send]').addEventListener('click', () => void send());
onMenuChange(() => { ({ menu, damaged } = loadMenu()); history.length = 0; render(); });
onKeepChange('prices', () => void paintSum());

async function load(): Promise<void> {
  $('[data-mn-fail]').hidden = true;
  try { ix = await loadKitchen(); recipes = byId(ix); } catch { $('[data-mn-fail]').hidden = false; }
  render();
}
$('[data-mn-retry]').addEventListener('click', () => void load());
if (damaged) { const w = $('[data-mn-warn]'); w.textContent = x('damaged'); w.hidden = false; }
render();
void load();
