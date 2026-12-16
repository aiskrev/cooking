// Страницата „Количка в eBag“: свързване → предложения → избор → преглед на промените → изрично потвърждение → резултат.
// Нищо не се променя в eBag, преди потребителят да натисне „Добави в eBag количката“ на екрана с промените.
import { intl, locale, num } from '../i18n/client';
import { te, type EbagKey } from '../i18n/ebag';
import { buildNeeds, parseLine, type Need, type RawItem } from '../lib/shopping/needs';
import { ApiError, api, getMe } from './account';
import { isChecked, loadChecked, loadEntries, syncShopping } from './shopping-store';

interface Product { id: string; name: string; pack: string | null; size: { dim: 'g' | 'ml' | 'pcs'; n: number } | null; price: number | null; unit: 'pcs' | 'kg'; step: number; min: number; max: number | null; available: boolean; url: string | null; quantity: number; basis: 'fit' | 'one'; capped: boolean; covers: number | null; sure: boolean }
interface CartItem { id: string; name: string; pack: string | null; unit: 'pcs' | 'kg'; quantity: number; price: number | null }
interface Cart { items: CartItem[]; total: number | null; stamp: string }
interface Outcome { id: string; name?: string; outcome: string }
interface Result { items: Outcome[]; cart: Cart | null; problem: string | null; url: string }
interface Row { need: Need; products: Product[]; on: boolean; id: string | null; qty: number; el: HTMLLIElement; q: string }

const x = (k: EbagKey, p?: Record<string, string | number>) => te(locale, k, p);
const root = document.querySelector<HTMLElement>('[data-ebag]')!;
const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const money = new Intl.NumberFormat(intl, { style: 'currency', currency: 'EUR' });
const clean = (v: number) => Math.round(v * 1000) / 1000;

type View = 'loading' | 'guest' | 'connect' | 'empty' | 'review' | 'confirm' | 'result';
function show(view: View, focus = false) {
  root.querySelectorAll<HTMLElement>('[data-view]').forEach((s) => { s.hidden = s.dataset.view !== view; });
  if (focus) { const h = root.querySelector<HTMLElement>(`[data-view="${view}"] h2`); h?.focus(); h?.scrollIntoView({ block: 'center' }); }
}
const say = (text: string) => { const m = $('[data-message]'); m.textContent = text; m.hidden = !text; };
let retry: (() => void) | null = null;
function problem(e: unknown, again: (() => void) | null) {
  const p = $('[data-problem]');
  p.hidden = false; $('[data-problem-text]').textContent = e instanceof ApiError ? e.message : x('error');
  retry = again; $('[data-retry]').hidden = !again;
}
const noProblem = () => { $('[data-problem]').hidden = true; };
$('[data-retry]').addEventListener('click', () => { noProblem(); retry?.(); });

// ---------- количества ----------
/** „1,2 кг“, „350 г“, „3 бр.“ */
function amount(dim: 'g' | 'ml' | 'pcs', n: number): string {
  const r = (v: number, k: number) => num(Math.round(v * k) / k);
  if (dim === 'pcs') return `${r(n, 2)} ${x('unitPcs')}`;
  const [small, large] = dim === 'g' ? (locale === 'bg' ? ['г', 'кг'] : ['g', 'kg']) : locale === 'bg' ? ['мл', 'л'] : ['ml', 'L'];
  return n >= 1000 ? `${r(n / 1000, 100)} ${large}` : `${n < 10 ? r(n, 2) : Math.round(n)} ${small}`;
}
const nameOf = (n: Need) => (locale === 'en' ? n.labelEn : n.label);
const needText = (n: Need) => {
  const parts = (['g', 'ml', 'pcs'] as const).flatMap((d) => (n[d] ? [amount(d, n[d]!)] : []));
  return parts.length ? x(n.approx ? 'needAbout' : 'need', { amount: parts.join(' + ') }) : x('needNone');
};
const qtyText = (p: { unit: 'pcs' | 'kg' }, q: number) => `${num(q)} ${x(p.unit === 'kg' ? 'unitKg' : 'unitPcs')}`;
const picked = (r: Row) => r.products.find((p) => p.id === r.id) ?? null;
const validQty = (q: number, p: Product) => Number.isFinite(q) && q >= p.min - 1e-9 && (!p.max || q <= p.max + 1e-9) && Math.abs(q / p.step - Math.round(q / p.step)) < 1e-6;

// ---------- списъкът ----------
let titles = new Map<string, string>();
/** Неотметнатите съставки на български: търсенето в магазина е по българските имена */
function listItems(): { items: RawItem[]; ticked: boolean; any: boolean } {
  const set = loadChecked(), entries = loadEntries(); let ticked = false;
  titles = new Map(entries.map((e) => [e.slug, e.titles?.[locale] ?? e.titles?.bg ?? e.title ?? e.slug]));
  const items = entries.flatMap((e) => {
    const lines = e.itemsByLang?.bg ?? e.items;
    const raw = e.raw?.length === lines.length ? e.raw : lines.map(parseLine);
    return raw.filter((_, i) => { const off = isChecked(set, e, i, e.items[i]); ticked ||= off; return !off; }).map((r) => ({ ...r, slug: e.slug }));
  });
  return { items, ticked, any: entries.length > 0 };
}

// ---------- предложения ----------
let rows: Row[] = [];
let run = 0; // ново зареждане прекратява предишното

async function review() {
  const mine = ++run; noProblem();
  const { items, ticked, any } = listItems(), needs = buildNeeds(items);
  if (!needs.length) { $('[data-empty-text]').textContent = x(any ? 'allTicked' : 'empty'); show('empty'); return; }
  show('review');
  $('[data-ticked]').hidden = !ticked; $('[data-sum]').hidden = true; $('[data-pantry]').hidden = true;
  const lists = { main: $('[data-needs]'), pantry: $('[data-pantry-list]') };
  lists.main.replaceChildren(); lists.pantry.replaceChildren(); rows = [];
  const progress = $('[data-progress]');
  for (let i = 0; i < needs.length; i += 8) {
    progress.textContent = x('searching', { n: i, total: needs.length });
    const part = needs.slice(i, i + 8);
    let results: { key: string; products: Product[] }[];
    try { results = (await suggest(part)); } catch (e) { if (mine === run) { progress.textContent = ''; failed(e, review); } return; }
    if (mine !== run) return;
    for (const need of part) {
      const products = results.find((r) => r.key === need.key)?.products ?? [];
      const row: Row = { need, products, on: false, id: null, qty: 0, el: el('li', { className: 'ebag-item' }), q: need.q };
      choose(row, products[0] ?? null); row.on = !need.pantry && !!products[0]?.sure;
      draw(row); rows.push(row); (need.pantry ? lists.pantry : lists.main).append(row.el);
      if (need.pantry) $('[data-pantry]').hidden = false;
    }
  }
  progress.textContent = x('found'); $('[data-sum]').hidden = false; total();
}
const suggest = async (needs: Pick<Need, 'key' | 'q' | 'g' | 'ml' | 'pcs' | 'perMl' | 'perPc'>[]) =>
  (await api<{ results: { key: string; products: Product[] }[] }>('/api/ebag/suggest', 'POST', { needs: needs.map(({ key, q, g, ml, pcs, perMl, perPc }) => ({ key, q, g, ml, pcs, perMl, perPc })) })).results;

const choose = (row: Row, p: Product | null) => { row.id = p?.id ?? null; row.qty = p?.quantity ?? 0; };

function draw(row: Row) {
  const { need } = row, p = picked(row), n = `eb-${rows.indexOf(row) >= 0 ? rows.indexOf(row) : rows.length}`;
  const box = el('input', { type: 'checkbox', checked: row.on, disabled: !p?.available });
  box.addEventListener('change', () => { row.on = box.checked; total(); });
  const from = need.from.map((s) => titles.get(s) ?? s).join(', ');
  const head = el('label', { className: 'check' }, box, el('span', {}, nameOf(need), el('span', { className: 'need' }, [needText(need), from && x('forRecipes', { titles: from })].filter(Boolean).join(' · '))));
  const pick = el('div', { className: 'ebag-pick' });
  if (p) {
    const select = el('select', { id: `${n}-p` }); select.setAttribute('aria-label', x('product', { name: nameOf(need) }));
    for (const o of row.products) {
      const text = [o.name, o.pack && !o.name.includes(o.pack) ? o.pack : '', o.price === null ? x('noPrice') : `${money.format(o.price)}${o.unit === 'kg' ? `/${x('unitKg')}` : ''}`, o.available ? '' : x('unavailable')].filter(Boolean).join(' · ');
      select.append(el('option', { value: o.id, textContent: text, selected: o.id === p.id, disabled: !o.available }));
    }
    const qty = el('input', { type: 'number', inputMode: 'decimal', min: String(p.min), step: String(p.step), value: String(row.qty), ...(p.max ? { max: String(p.max) } : {}) });
    qty.setAttribute('aria-label', `${x('quantity')}: ${nameOf(need)}`);
    const info = el('p', { className: 'muted small' }); info.setAttribute('aria-live', 'polite');
    const note = () => {
      const bits = [p.size ? x('covers', { amount: amount(p.size.dim, p.size.n * row.qty) }) : '', p.price === null ? '' : money.format(p.price * row.qty)].filter(Boolean);
      info.replaceChildren(bits.join(' · ') + (bits.length ? '. ' : ''), p.basis === 'one' ? `${x('oneOnly')} ` : '', p.capped ? `${x('capped')} ` : '');
      if (p.url) { const a = el('a', { href: p.url, target: '_blank', rel: 'noopener', textContent: x('viewProduct') }); a.setAttribute('aria-label', `${x('viewProduct')}: ${p.name}`); info.append(a); }
    };
    qty.addEventListener('input', () => { row.qty = Number(qty.value.replace(',', '.')); row.on = true; box.checked = true; qty.setAttribute('aria-invalid', String(!validQty(row.qty, p))); if (validQty(row.qty, p)) note(); total(); });
    select.addEventListener('change', () => { choose(row, row.products.find((o) => o.id === select.value) ?? null); row.on = true; draw(row); row.el.querySelector('select')?.focus(); total(); });
    note();
    pick.append(select, el('div', { className: 'ebag-qty' }, qty, el('span', {}, x(p.unit === 'kg' ? 'unitKg' : 'unitPcs'))), info);
  } else pick.append(el('p', { className: 'muted', textContent: x('notFound') }));

  // друго търсене за същата съставка
  const input = el('input', { type: 'search', value: row.q, maxLength: 80 }); input.setAttribute('aria-label', x('otherLabel', { name: nameOf(need) }));
  const go = el('button', { type: 'button', className: 'btn small secondary', textContent: x('search') }), out = el('span', { className: 'small' }); out.setAttribute('role', 'status');
  const find = async () => {
    const q = input.value.trim(); if (q.length < 2) return;
    go.disabled = true; out.textContent = '';
    try {
      const products = (await suggest([{ ...need, q }]))[0]?.products ?? [];
      if (!products.length) { out.textContent = x('nothing', { q }); return; }
      row.q = q; row.products = products; choose(row, products.find((o) => o.available) ?? products[0]); row.on = !!picked(row)?.available;
      draw(row); row.el.querySelector('select')?.focus(); total();
    } catch (e) { out.textContent = e instanceof ApiError ? e.message : x('error'); } finally { go.disabled = false; }
  };
  go.addEventListener('click', find); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
  pick.append(el('details', { open: !p }, el('summary', { textContent: x('other') }), el('div', { className: 'ebag-search' }, input, go, out)));
  row.el.replaceChildren(head, pick);
}

const chosen = () => rows.filter((r) => r.on && picked(r)?.available);
function total() {
  const list = chosen(), sum = list.reduce((s, r) => s + (picked(r)!.price ?? 0) * (r.qty || 0), 0);
  $('[data-total]').textContent = !list.length ? x('chooseOne') : [sum > 0 ? x('total', { sum: money.format(sum) }) : '', list.some((r) => picked(r)!.price === null) ? x('totalUnknown') : ''].filter(Boolean).join(' ');
  $('[data-form-error]').hidden = true;
}

// ---------- потвърждение ----------
interface Line { id: string; name: string; unit: 'pcs' | 'kg'; quantity: number; keys: string[] }
let lines: Line[] = [], cart: Cart | null = null, key = '', busy = false;

$('[data-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = (text: string) => { const p = $('[data-form-error]'); p.textContent = text; p.hidden = false; };
  const list = chosen();
  if (!list.length) return error(x('chooseOne'));
  const bad = list.find((r) => !validQty(r.qty, picked(r)!));
  if (bad) { error(x('badQuantity', { name: nameOf(bad.need) })); bad.el.querySelector<HTMLInputElement>('input[type=number]')?.focus(); return; }
  const byId = new Map<string, Line>();
  for (const r of list) { const p = picked(r)!, l = byId.get(p.id); if (l) { l.quantity = clean(l.quantity + r.qty); l.keys.push(r.need.key); } else byId.set(p.id, { id: p.id, name: p.name, unit: p.unit, quantity: r.qty, keys: [r.need.key] }); }
  lines = [...byId.values()];
  say('');
  await toConfirm();
});

async function toConfirm(known?: Cart) {
  if (busy) return;
  busy = true; noProblem();
  try { cart = known ?? (await api<{ cart: Cart }>('/api/ebag/cart')).cart; } catch (e) { failed(e, () => toConfirm()); return; } finally { busy = false; }
  key = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2).padEnd(12, '0')}`; // едно потвърждение = един ключ
  const have = (id: string) => clean(cart!.items.filter((i) => i.id === id).reduce((s, i) => s + i.quantity, 0));
  $('[data-changes]').replaceChildren(...lines.map((l) => { const b = have(l.id), after = qtyText(l, clean(b + l.quantity)); return el('li', { textContent: b ? x('rowMore', { name: l.name, before: num(b), after }) : x('rowNew', { name: l.name, after }) }); }));
  const others = cart.items.filter((i) => !lines.some((l) => l.id === i.id));
  $('[data-others]').hidden = !others.length; $('[data-others]').textContent = x('cartOthers', { list: others.map((i) => `${i.name} – ${qtyText(i, i.quantity)}`).join('; ').replace(/\.$/, '') });
  show('confirm', true);
}
$('[data-back]').addEventListener('click', () => { noProblem(); show('review', true); });
$('[data-again]').addEventListener('click', () => { say(''); review(); });

const applyButton = $<HTMLButtonElement>('[data-apply]');
async function apply() {
  if (busy || !cart) return;
  busy = true; applyButton.disabled = true; noProblem(); say(x('adding'));
  try {
    const r = await api<Result>('/api/ebag/cart', 'POST', { key, stamp: cart.stamp, items: lines.map(({ id, quantity, keys }) => ({ id, quantity, keys })) });
    say(''); result(r);
  } catch (e) {
    say('');
    // количката е друга: показват се новите количества и се иска ново потвърждение
    if (e instanceof ApiError && e.code === 'cart_changed') { busy = false; await toConfirm(); problem(e, null); } else failed(e, apply); // повторението е със същия ключ
  } finally { busy = false; applyButton.disabled = false; }
}
applyButton.addEventListener('click', apply);

function result(r: Result) {
  const added = r.items.filter((i) => i.outcome === 'added').length, unchecked = r.items.some((i) => i.outcome === 'unchecked');
  $('[data-result-title]').textContent = x(unchecked ? 'resultUnchecked' : added === r.items.length ? 'resultOk' : added ? 'resultPart' : 'resultNone');
  $('[data-outcomes]').replaceChildren(...r.items.map((i) => el('li', { textContent: `${i.name ?? lines.find((l) => l.id === i.id)?.name ?? i.id} – ${x(`outcome.${i.outcome}` as EbagKey)}` })));
  $<HTMLAnchorElement>('[data-cart-link]').href = r.url;
  show('result', true);
}

// ---------- свързване ----------
/** Връзката с eBag е изтекла или прекратена → обратно към свързването */
function failed(e: unknown, again: () => void) {
  if (e instanceof ApiError && e.code === 'ebag_auth') { linked(false); show('connect', true); problem(e, null); } else problem(e, again);
}
const linked = (on: boolean) => { $('[data-disconnect]').hidden = !on; };
$('[data-connect]').addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLButtonElement; b.disabled = true; noProblem();
  try { location.assign((await api<{ url: string }>('/api/ebag/connect', 'POST', {})).url); } catch (er) { problem(er, null); b.disabled = false; }
});
$('[data-disconnect]').addEventListener('click', async () => {
  if (!confirm(x('disconnectAsk'))) return;
  run++; noProblem();
  try { const r = await api<{ message: string }>('/api/ebag/disconnect', 'POST', {}); linked(false); show('connect', true); say(r.message); } catch (e) { problem(e, null); }
});
$('[data-copy]').addEventListener('click', async () => {
  const text = buildNeeds(listItems().items).map((n) => `• ${nameOf(n)} – ${needText(n)}`).join('\n');
  const out = $('[data-foot-status]');
  try { await navigator.clipboard.writeText(text); out.textContent = x('copied'); } catch { out.textContent = x('copyFail'); }
});

async function start() {
  noProblem(); show('loading');
  const back = location.hash.slice(1);
  if (['connected', 'denied', 'failed'].includes(back)) { say(x(back as EbagKey)); history.replaceState(null, '', location.pathname); }
  if (!(await getMe()).user) { show('guest'); return; }
  try { await syncShopping(); } catch { /* списъкът от браузъра е достатъчен */ }
  let s: { connected: boolean };
  try { s = await api('/api/ebag/status'); } catch (e) { problem(e, start); return; }
  linked(s.connected);
  if (s.connected) await review(); else show('connect');
}
start();
