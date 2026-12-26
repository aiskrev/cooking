// „Замени“ на страницата на рецептата: малък бутон до продукта, прозорец с преглед, „Върни оригинала“ и бележки към стъпките.
import { locale, intl } from '../i18n/client';
import { tSwap } from '../i18n/features/swap';
import { ingredientLine, type Ing } from '../i18n/ingredients';
import { choose, refuse, stillValid, undo, type ActiveSwap, type Option, type RowOptions } from '../lib/swap/index';
import { swapLine } from '../lib/swap/line';
import type { PageOption, PageRow, PageSwaps } from '../lib/swap/view';
import { base, getServings, recipeId, root } from './recipe-state';
import { shop } from './recipe-tools';
import { activeSwaps, saveSwaps, swapsReady } from './swap-store';

const box = document.querySelector<HTMLElement>('[data-swap]');
const read = <T>(id: string): T | null => { try { return JSON.parse(document.getElementById(id)?.textContent || 'null'); } catch { return null; } };
const data = read<PageSwaps>('swap-data'), ings = read<{ lines: Partial<Record<'bg' | 'en', Ing[]>> }>('ing-data')?.lines;
if (root && box && data?.rows.length && ings?.[locale] && typeof HTMLDialogElement !== 'undefined') setup(root, box, data, ings[locale]!, ings);

function setup(page: HTMLElement, box: HTMLElement, data: PageSwaps, mine: Ing[], ings: Partial<Record<'bg' | 'en', Ing[]>>): void {
  type Key = Parameters<typeof tSwap>[1];
  const x = (k: Key, p?: Record<string, string | number>) => tSwap(locale, k, p);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string | false | undefined)[]) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k): k is Node | string => !!k)); return n; };
  const list = (l: readonly (string | number)[]) => new Intl.ListFormat(intl, { type: 'conjunction' }).format(l.map(String));
  const labels = (l: readonly string[]) => list(l.map((a) => (data.labels[a] ?? a).toLocaleLowerCase(intl)));
  const name = (i: number) => mine[i]?.n ?? '';
  const names = (i: number) => ({ bg: ings.bg?.[i]?.n ?? name(i), en: ings.en?.[i]?.n ?? name(i) });
  // Същият вид като при сглобяване: логиката за избор и проверка е обща
  const option = (o: PageOption): Option => ({ id: o.id, to: o.to, state: o.st, al: o.al, maybe: o.may ?? [], q: o.q, share: o.share, notes: {} });
  const rows: RowOptions[] = data.rows.map((r) => ({ i: r.i, from: { key: r.key, ...names(r.i) }, steps: { bg: [], en: [] }, al: r.al ?? [], opts: (r.opts ?? []).map(option), not: [] }));
  const rowOf = (i: number) => rows.find((r) => r.i === i)!, pageRow = (i: number): PageRow => data.rows.find((r) => r.i === i)!;
  const lis = [...page.querySelectorAll<HTMLElement>('[data-ing]')], steps = [...page.querySelectorAll<HTMLElement>('[data-step]')];
  const dlg = $<HTMLDialogElement>('[data-swap-dialog]'), select = $<HTMLSelectElement>('[data-swap-product]'), body = $('[data-swap-body]'), error = $('[data-swap-error]');
  const use = $<HTMLButtonElement>('[data-swap-use]'), back = $<HTMLButtonElement>('[data-swap-undo]'), status = $('[data-swap-status]');
  let row = data.rows[0], picked: PageOption | null = null;
  const current = (): ActiveSwap[] => stillValid(activeSwaps(recipeId), rows).ok;

  // ---------- запис ----------
  async function apply(next: ActiveSwap[], text: string): Promise<void> {
    const saved = saveSwaps(recipeId, next), parts = [text, ...(saved ? [] : [x('nostore')])];
    status.textContent = parts.join(' ');
    let has = false; try { has = (localStorage.getItem('shopping-list') ?? '').includes(recipeId); } catch { /* без съхранение няма и списък */ }
    if (!has) return;
    const r = await shop().then((m) => m.refreshRecipe(recipeId)).catch(() => ({ ok: false, updated: 1 }));
    if (!r.ok || r.updated) status.textContent = [...parts, x(r.ok ? 'list' : 'listFail')].join(' ');
  }
  const restore = (i: number) => { void apply(undo(current(), i), x('undone', { from: name(i) })); };

  // ---------- страницата ----------
  const buttons = new Map<number, { b: HTMLButtonElement; u: HTMLButtonElement }>();
  for (const r of data.rows) {
    if (!r.opts?.length || !lis[r.i]) continue;
    const b = el('button', { type: 'button', className: 'link-btn swap-btn' }), u = el('button', { type: 'button', className: 'link-btn swap-btn', textContent: x('row.undo'), hidden: true });
    u.setAttribute('aria-label', x('row.undoLabel', { name: name(r.i) })); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', () => open(r.i)); u.addEventListener('click', () => { restore(r.i); b.focus(); });
    lis[r.i].classList.add('has-swap'); lis[r.i].append(el('span', { className: 'swap-actions' }, b, u)); buttons.set(r.i, { b, u });
  }
  function paint(): void {
    const on = current();
    for (const [i, { b, u }] of buttons) {
      const has = on.some((s) => s.i === i);
      b.textContent = x(has ? 'row.change' : 'row'); b.setAttribute('aria-label', x(has ? 'row.changeLabel' : 'row.label', { name: name(i) })); u.hidden = !has;
    }
    $('[data-swap-mine]').hidden = !on.length;
    $('[data-swap-list]').replaceChildren(...on.map((s) => {
      const b = el('button', { type: 'button', className: 'link-btn', textContent: x('undo') }); b.setAttribute('aria-label', x('row.undoLabel', { name: name(s.i) }));
      b.addEventListener('click', () => { restore(s.i); ($('[data-swap-mine]').hidden ? $('[data-swap-open]') : $('#h-swap')).focus(); });
      return el('li', {}, el('span', { textContent: x('mine.item', { to: s.to[locale], from: name(s.i) }) }), b);
    }));
    const al = [...new Set(on.flatMap((s) => s.to.al))], alBox = $('[data-swap-allergens]');
    alBox.hidden = !al.length; alBox.textContent = al.length ? x('mine.al', { list: labels(al) }) : '';
    $('[data-swap-undo-all]').hidden = on.length < 2;
    page.querySelectorAll('.swap-note').forEach((n) => n.remove());
    for (const s of on) for (const n of new Set(pageRow(s.i).steps ?? [])) steps[n - 1]?.querySelector('.step-body')?.append(el('p', { className: 'step-note swap-note', textContent: x('step', { to: s.to[locale], from: name(s.i) }) }));
  }
  document.addEventListener('recipe:swapped', paint);
  $('[data-swap-undo-all]').addEventListener('click', () => { void apply([], x('undoneAll')); $('[data-swap-open]').focus(); });

  // ---------- прозорецът ----------
  function open(i?: number): void {
    const on = current();
    select.replaceChildren(...data.rows.map((r) => el('option', { value: String(r.i), textContent: ingredientLine(locale, { ...mine[r.i], o: undefined }) })));
    row = pageRow(i ?? on[0]?.i ?? data.rows.find((r) => r.opts?.length)?.i ?? data.rows[0].i); select.value = String(row.i);
    draw(); dlg.showModal(); (i === undefined ? select : body.querySelector<HTMLElement>('input:checked') ?? select).focus();
  }
  $('[data-swap-open]').addEventListener('click', () => open());
  $('[data-swap-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  select.addEventListener('change', () => { row = pageRow(Number(select.value)); draw(); });

  const stateText = (o: PageOption) => (o.st === 'checked' ? x('state.checked', { date: o.on ? new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(o.on)) : '' }) : x(`state.${o.st}` as Key));
  function draw(): void {
    const active = current().find((s) => s.i === row.i), opts = row.opts ?? [];
    picked = opts.find((o) => o.id === active?.id) ?? opts[0] ?? null; error.textContent = '';
    const parts: Node[] = [];
    if (opts.length) {
      const set = el('fieldset', {}, el('legend', { textContent: x('choices') }));
      for (const o of opts) {
        const r = el('input', { type: 'radio', name: 'swap-to', value: o.id, checked: o === picked });
        r.addEventListener('change', () => { picked = o; error.textContent = ''; preview(); });
        set.append(el('label', { className: 'swap-opt' }, r, el('span', {}, o.to[locale], el('small', { className: `swap-state is-${o.st}`, textContent: stateText(o) }))));
      }
      parts.push(set, el('div', { className: 'swap-preview' }));
      (parts[1] as HTMLElement).setAttribute('aria-live', 'polite');
    } else parts.push(el('p', { className: 'swap-none', textContent: x('none', { name: name(row.i) }) }));
    if (row.not?.length) parts.push(el('div', { className: 'swap-not' }, el('h3', { textContent: x('not') }), el('ul', {}, ...row.not.map((n) => el('li', { textContent: `${n.n} – ${n.why}` })))));
    body.replaceChildren(...parts); preview();
  }
  function preview(): void {
    const on = current(), active = on.find((s) => s.i === row.i), o = picked, out = body.querySelector<HTMLElement>('.swap-preview');
    $('[data-swap-foot]').hidden = !o; back.hidden = !active; use.disabled = !!active && active.id === o?.id; use.textContent = x(use.disabled ? 'using' : 'use');
    if (!o || !out) return;
    const ing = mine[row.i], shown = { to: o.to, base, ...(o.q ?? {}), ...(o.share ? { rest: 1 - o.share } : {}) }, p = (t: string, cls = '') => el('p', { textContent: t, className: cls });
    const fresh = o.al.filter((a) => !data.al.includes(a)), st = row.steps ?? [], sameKey = o.to.key === row.key;
    const dl = el('dl', {}, el('div', {}, el('dt', { textContent: x('before') }), el('dd', { textContent: ingredientLine(locale, ing, getServings() / base) })), el('div', {}, el('dt', { textContent: x('after') }), el('dd', { textContent: swapLine(locale, shown, ing, getServings(), base) })));
    const src = el('p', { className: 'small muted' });
    if (o.st === 'recipe') src.textContent = `„${o.text}“`; else src.append(`${x('state.suggestion.hint')} `, ...(o.src ? [`${x('source')} `, el('a', { href: o.src.u, textContent: o.src.t }), '.'] : [x('source.none')]));
    if (o.st === 'recipe' && locale === 'en') src.textContent = `“${o.text}”`;
    if (o.st === 'checked') src.firstChild!.textContent = '';
    out.replaceChildren(el('h3', { textContent: x('preview') }), dl, src, p(x(o.q ? 'amount.given' : 'amount.none')),
      ...(o.notes ?? []).map(([k, t]) => el('p', { className: k === 'limits' ? 'swap-warn' : '' }, `${x(`note.${k}` as Key)}: ${t}`)),
      ...(fresh.length ? [p(x('al.new', { list: labels(fresh) }), 'swap-warn')] : []), ...(o.al.length ? [p(x('al.adds', { list: labels(o.al) }))] : []), ...(o.may?.length ? [p(x('al.may', { list: labels(o.may) }))] : []), p(x('al.label'), 'small muted'),
      ...(st.length && !sameKey ? [p(tSwap.n(locale, 'steps', st.length, { list: list(st), name: name(row.i) }), 'swap-warn')] : []),
      ...(!sameKey && data.rows.some((r) => r.key === o.to.key) ? [p(x('already'))] : []));
  }
  use.addEventListener('click', () => {
    if (!picked) return;
    const on = current(), r = rowOf(row.i), o = option(picked), no = refuse(on, r, o);
    if (no === 'cycle') { error.textContent = x('cycle', { to: o.to[locale], from: name(row.i) }); return; }
    const from = name(row.i); dlg.close();
    void apply(choose(on, r, o, base), x('done', { from, to: o.to[locale] }));
  });
  back.addEventListener('click', () => { const i = row.i; dlg.close(); restore(i); });

  box.hidden = false;
  void swapsReady.then(() => {
    const { ok, gone } = stillValid(activeSwaps(recipeId), rows);
    if (gone.length) { saveSwaps(recipeId, ok); status.textContent = tSwap.n(locale, 'gone', gone.length); } else paint();
  });
}
