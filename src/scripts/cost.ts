// „Себестойност и бюджет“: сметката по въведените цени. Цените са в „prices“ (keep.ts); нищо не се изпраща никъде.
import { locale, intl } from '../i18n/client';
import { ingredientLine, nice } from '../i18n/ingredients';
import { tCost } from '../i18n/features/cost';
import { CURRENCIES, estimate, mergeStore, parseMoney, parseQty, readStore, unitsFor, validDate, type Currency, type Line, type Price, type PriceUnit, type Store } from '../lib/cost/index';
import { needsOf } from '../lib/cost/needs';
import { qtyText } from '../lib/shopping/combine';
import { makeEntry, type RecipeData, type Swap } from '../lib/shopping/entry';
import { forShopping } from '../lib/swap/index';
import { el } from './el';
import { keepDel, keepGet, keepSet, onKeepChange } from './keep';
import { loadEntries, loadExtra, onListChange } from './shopping-local';

const format = { line: ingredientLine, nice };
type K = Parameters<typeof tCost>[1];
const x = (k: K, p?: Record<string, string | number>) => tCost(locale, k, p);
const box = document.querySelector<HTMLDetailsElement>('[data-cost]');

const two = (n: number) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const day = (s: string) => new Intl.DateTimeFormat(intl, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(s));
const money = (cents: number, cur: Currency) => new Intl.NumberFormat(intl, { style: 'currency', currency: cur }).format(cents / 100);
const amount = (milli: number, unit: string) => qtyText(locale, milli / 1000, unit);
const packAmount = (p: Price) => `${new Intl.NumberFormat(intl, { maximumFractionDigits: 3 }).format(p.qty / 1000)} ${x(`u.${p.unit}` as K)}`;
const plain = (milli: number) => String(milli / 1000).replace('.', locale === 'bg' ? ',' : '.');

const load = () => readStore(keepGet('prices'));
const save = (s: Store): boolean => keepSet('prices', undefined, s);

if (box) setup(box, box.querySelector<HTMLElement>('[data-cost-body]')!, box.dataset.cost as 'recipe' | 'list');

function setup(box: HTMLDetailsElement, body: HTMLElement, mode: 'recipe' | 'list'): void {
  const status = el('p', { className: 'small', data: { costStatus: '' } });
  status.setAttribute('role', 'status');
  const view = el('div'), tools = el('div', { className: 'cost-tools' });
  body.replaceChildren(view, status, tools);

  // ---------- кои нужди ----------
  let needs: () => ReturnType<typeof needsOf>, portions = () => undefined as number | undefined;
  if (mode === 'recipe') {
    let data: RecipeData | null = null;
    const page = document.querySelector<HTMLElement>('[data-recipe]');
    try { const v = JSON.parse(document.getElementById('ing-data')?.textContent || 'null'); const id = location.pathname.split('/').filter(Boolean).pop()!; data = v?.lines ? { id, servings: Number(page?.dataset.baseServings || 1), titles: v.titles, lines: v.lines } : null; } catch { /* без данни блокът остава скрит */ }
    if (!data) return;
    const d = data;
    void import('./recipe-state').then(({ getServings }) => import('./swap-store').then(({ activeSwaps, swapsReady }) => {
      portions = getServings;
      needs = () => {
        const swaps = new Map<number, Swap>(forShopping(activeSwaps(d.id), d.servings, d.lines.bg).map((s) => [s.i, s]));
        const items = (d.lines.bg ?? d.lines.en ?? []).map((_, i) => swaps.get(i) ?? i);
        return needsOf([makeEntry(d, { servings: getServings(), items }, 0, format)], locale);
      };
      document.addEventListener('recipe:scaled', paint);
      document.addEventListener('recipe:swapped', paint);
      box.hidden = false; paint();
      void swapsReady.then(paint);
    }));
  } else {
    needs = () => needsOf(loadEntries(), locale, loadExtra());
    document.addEventListener('shopping:render', paint);
    onListChange(paint);
    box.hidden = false;
  }
  onKeepChange('prices', () => paint());

  // ---------- изглед ----------
  function row(l: Line): HTMLLIElement {
    const parts: string[] = [];
    if (l.milli !== undefined) parts.push(x('need', { q: amount(l.milli, l.unit) }));
    if (l.price) parts.push([x('pack', { price: money(l.price.cents, l.price.cur), q: packAmount(l.price) }), l.price.shop, x('from', { date: day(l.price.date) }), l.price.until && l.status !== 'expired' ? x('valid', { date: day(l.price.until) }) : ''].filter(Boolean).join(', '));
    if (l.have) parts.push(x('have', { q: amount(l.have, l.unit) }));
    const result = l.status === 'ok'
      ? `${x('used', { sum: money(l.used!, l.cur!) })} · ${l.packs ? tCost.n(locale, 'buy', l.packs, { sum: money(l.buy!, l.cur!) }) : x('buy.none')}`
      : x(l.unit === '?' ? 'st.manual' : (`st.${l.status}` as K), l.price?.until ? { date: day(l.price.until) } : {});
    const li = el('li', { className: 'cost-row', data: { key: l.key, costState: l.status } },
      el('span', { className: 'cost-name', textContent: l.name }),
      parts.length ? el('span', { className: 'small muted', textContent: parts.join(' · ') }) : null,
      el('span', { className: l.status === 'ok' ? 'cost-result' : 'cost-result muted', textContent: result }));
    if (l.milli !== undefined && l.unit !== '?' && !l.unit.startsWith('u:')) {
      const b = el('button', { type: 'button', className: 'link-btn cost-btn', textContent: x(l.price ? 'edit' : 'add'), data: { f: l.key } });
      b.setAttribute('aria-label', x(l.price ? 'edit.label' : 'add.label', { name: l.name })); b.setAttribute('aria-haspopup', 'dialog');
      b.addEventListener('click', () => open(l));
      li.append(b);
    }
    return li;
  }
  function paint(): void {
    if (!needs) return;
    const { store, dropped } = load(), r = estimate(needs(), store, today(), portions());
    const focus = (document.activeElement as HTMLElement | null)?.closest?.('.cost-row')?.getAttribute('data-key');
    const out: (Node | false)[] = [el('p', { className: 'small muted', textContent: x('lead') })];
    if (dropped) out.push(el('p', { className: 'panel-warn', textContent: x('damaged') }));
    box.dataset.complete = String(r.complete);
    if (!r.lines.length) out.push(el('p', { textContent: x('nothing') }));
    else if (!r.sums.length) out.push(el('p', { textContent: x('empty') }));
    else {
      if (r.sums.length > 1) out.push(el('p', { className: 'panel-warn', textContent: x('mixed') }));
      for (const s of r.sums) {
        const pair = (key: string, label: K, v: number) => el('div', { data: { sum: `${key}-${s.cur}` } }, el('dt', { textContent: x(label) }), el('dd', { textContent: money(v, s.cur) }));
        out.push(el('h3', { textContent: `${x(r.complete ? 'sum.full' : 'sum.partial')}${r.sums.length > 1 ? ` (${s.cur})` : ''}` }),
          el('dl', { className: 'cost-sums' }, pair('used', 'sum.used', s.used), pair('buy', 'sum.buy', s.buy), r.perPortion !== undefined && pair('portion', 'sum.portion', r.perPortion)));
      }
      out.push(el('p', { className: 'small muted', textContent: x(r.complete ? 'sum.full.note' : 'sum.partial.note') }));
    }
    const priced = r.lines.filter((l) => l.status === 'ok');
    if (priced.length) out.push(el('ul', { className: 'cost-list' }, ...priced.map(row)));
    if (r.missing.length) out.push(el('h3', { textContent: x('missing') }), el('ul', { className: 'cost-list', data: { missing: '' } }, ...r.missing.map(row)));
    if (mode === 'list') box.hidden = !r.lines.length && !dropped;
    view.replaceChildren(...out.filter((n): n is Node => !!n));
    exportBtn.disabled = clearBtn.disabled = !Object.keys(store.prices).length && !dropped;
    if (focus) view.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus)}"] button`)?.focus({ preventScroll: true });
  }
  const say = (t: string, ok = true) => { status.textContent = ok ? t : `${t} ${x('nostore')}`; };

  // ---------- формата ----------
  const field = (label: string, control: HTMLInputElement | HTMLSelectElement) => el('label', {}, el('span', { textContent: label }), control);
  const input = (name: string, props: Partial<HTMLInputElement> = {}) => el('input', { name, type: 'text', autocomplete: 'off', ...props });
  const select = (name: string, values: readonly [string, string][]) => el('select', { name }, ...values.map(([value, textContent]) => el('option', { value, textContent })));
  function open(l: Line): void {
    const { store } = load(), p = store.prices[l.key];
    const qty = input('qty', { inputMode: 'decimal', value: p ? plain(p.qty) : '' }), unit = select('unit', unitsFor(l.unit).map((u) => [u, x(`u.${u}` as K)]));
    const price = input('price', { inputMode: 'decimal', value: p ? (p.cents / 100).toFixed(2).replace('.', locale === 'bg' ? ',' : '.') : '' }), cur = select('cur', CURRENCIES.map((c) => [c, c]));
    const shop = input('shop', { maxLength: 60, value: p?.shop ?? '' }), date = input('date', { type: 'date', value: p?.date ?? today() }), until = input('until', { type: 'date', value: p?.until ?? '' });
    const have = input('have', { inputMode: 'decimal', value: store.have[l.key] ? plain(store.have[l.key]) : '' });
    if (p) unit.value = p.unit;
    cur.value = p?.cur ?? 'EUR';
    const error = el('p', { className: 'panel-warn' }); error.setAttribute('role', 'alert');
    const close = el('button', { type: 'button', className: 'round-btn', textContent: '×' }); close.setAttribute('aria-label', x('close'));
    const remove = el('button', { type: 'button', className: 'btn small secondary', textContent: x('remove'), hidden: !p });
    const title = el('h2', { id: 'h-cost-dlg', textContent: x('dlg.title', { name: l.name }) });
    const form = el('form', { noValidate: true }, el('div', { className: 'cost-head' }, title, close),
      field(x('f.qty'), qty), field(x('f.unit'), unit), field(x('f.price'), price), field(x('f.cur'), cur), field(x('f.shop'), shop), field(x('f.date'), date), field(x('f.until'), until), field(x('f.have', { unit: x(`u.${unitsFor(l.unit)[0]}` as K) }), have),
      error, el('div', { className: 'cost-foot' }, el('button', { type: 'submit', className: 'btn small', textContent: x('save') }), remove));
    const dlg = el('dialog', { className: 'cost-dialog' }, form); dlg.setAttribute('aria-labelledby', 'h-cost-dlg');
    const done = (message: string, ok: boolean) => { dlg.close(); say(message, ok); paint(); view.querySelector<HTMLElement>(`[data-key="${CSS.escape(l.key)}"] button`)?.focus(); };
    close.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); view.querySelector<HTMLElement>(`[data-key="${CSS.escape(l.key)}"] button`)?.focus(); });
    remove.addEventListener('click', () => { const s = load().store; delete s.prices[l.key]; delete s.have[l.key]; done(x('removed', { name: l.name }), save(s)); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fail = (k: K, at: HTMLElement) => { error.textContent = x(k); at.focus(); };
      const q = parseQty(qty.value), c = parseMoney(price.value), h = have.value.trim() ? parseQty(have.value) : 0;
      if (q === null) return fail('err.qty', qty);
      if (c === null) return fail('err.price', price);
      if (!validDate(date.value)) return fail('err.date', date);
      if (until.value && (!validDate(until.value) || until.value < date.value)) return fail('err.until', until);
      if (h === null) return fail('err.have', have);
      const s = load().store;
      s.prices[l.key] = { qty: q, unit: unit.value as PriceUnit, cents: c, cur: cur.value as Currency, date: date.value, name: l.name, ...(until.value ? { until: until.value } : {}), ...(shop.value.trim() ? { shop: shop.value.trim().slice(0, 60) } : {}) };
      if (h) s.have[l.key] = h; else delete s.have[l.key];
      done(x('saved', { name: l.name }), save(s));
    });
    document.body.append(dlg); dlg.showModal(); (p ? price : qty).focus();
  }

  // ---------- износ, внос, изтриване ----------
  const exportBtn = el('button', { type: 'button', className: 'btn small secondary', textContent: x('export'), data: { costExport: '' } });
  const file = el('input', { type: 'file', accept: 'application/json,.json', className: 'sr-only', tabIndex: -1 }); file.setAttribute('aria-hidden', 'true');
  const importBtn = el('button', { type: 'button', className: 'btn small secondary', textContent: x('import'), data: { costImport: '' } });
  const clearBtn = el('button', { type: 'button', className: 'btn small secondary', textContent: x('clear'), data: { costClear: '' } });
  tools.append(exportBtn, importBtn, file, clearBtn);
  exportBtn.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(load().store, null, 1)], { type: 'application/json' }));
    const a = el('a', { href: url, download: `prices-${today()}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  importBtn.addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files?.[0]; file.value = '';
    if (!f) return;
    let parsed: unknown = null;
    try { if (f.size <= 500_000) parsed = JSON.parse(await f.text()); } catch { /* повреден файл */ }
    const inc = parsed === null ? null : readStore(parsed);
    if (!inc || !(Object.keys(inc.store.prices).length + Object.keys(inc.store.have).length)) { status.textContent = x('import.bad'); return; }
    const ok = save(mergeStore(load().store, inc.store)); say(x(inc.dropped ? 'import.partial' : 'imported'), ok); paint();
  });
  let armed = 0;
  const disarm = () => { clearTimeout(armed); armed = 0; clearBtn.textContent = x('clear'); };
  clearBtn.addEventListener('click', () => {
    if (!armed) { clearBtn.textContent = x('clear.confirm'); armed = window.setTimeout(disarm, 6000); return; }
    disarm(); keepDel('prices'); status.textContent = x('cleared'); paint(); importBtn.focus();
  });
  clearBtn.addEventListener('blur', () => { if (armed) disarm(); });
  if (mode === 'list') paint();
}
