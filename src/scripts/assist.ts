// „Въпрос за рецептата“ (F07) в страницата и в режима „готвене“. Отговорите ги прави src/lib/assist/answer.ts от данните на самата страница: без мрежа и без запис.
// Разговорът живее само в паметта на страницата; друга рецепта или друг език е друга страница и започва празен.
import { locale } from '../i18n/client';
import { tAssist } from '../i18n/features/assist';
import type { Ing } from '../i18n/ingredients';
import { answer, MAX_QUESTION } from '../lib/assist/answer';
import type { Answer, Ask, AssistPage, Ctx, Part, Ref, State, StepText } from '../lib/assist/types';
import type { PageSwaps } from '../lib/swap/view';
import { cook, type CookControls } from './cook-mode';
import { el } from './el';
import { base, getServings, recipeId, root } from './recipe-state';
import { rowsOf, validSwaps } from './swap-rows';
import { activeSwaps, swapsReady } from './swap-store';
import cssUrl from '../styles/assist.css?url';

declare const __ASSIST__: boolean; // astro.config.mjs: вярно само при ENABLE_ASSIST=1
const KEEP = 12;
type Key = Parameters<typeof tAssist>[1];
const x = (k: Key, p?: Record<string, string | number>) => tAssist(locale, k, p);
const read = <T>(id: string): T | null => { try { return JSON.parse(document.getElementById(id)?.textContent || 'null'); } catch { return null; } };
/** Отговорът на екрана. По него се закача и допълнителният блок на външния помощник, когато е включен при сглобяване. */
export interface Shown { box: HTMLElement; ask: Ask; answer: Answer; state: State; v: string }

// Стилът се добавя чак тук (не с import): иначе Astro го вгражда във всяка рецепта
const styles = new Promise<void>((done) => { const link = el('link', { rel: 'stylesheet', href: cssUrl }); link.onload = link.onerror = () => done(); document.head.append(link); });
const page = read<AssistPage>('assist-data'), steps = read<{ steps: StepText[] }>('cook-data')?.steps, lines = read<{ lines: Partial<Record<'bg' | 'en', Ing[]>> }>('ing-data')?.lines, swap = read<PageSwaps>('swap-data') ?? { rows: [], al: [], labels: {} };
const home = document.querySelector<HTMLElement>('[data-assist-body]');
const ui = page && steps && lines?.[locale] && home ? setup(page, steps, lines[locale]!, home) : null;
const extra = __ASSIST__ ? import('./assist-ai').catch(() => {}) : null; // при провал остава само помощта по правила
/** Блокът се показва готов: със стила и с избраните замени на профила */
export const ready: Promise<unknown> = ui ? Promise.all([styles, extra, Promise.race([swapsReady, new Promise((r) => setTimeout(r, 1500))])]).then(() => ui.show()) : Promise.reject(new Error('assist'));
ready.catch(() => {});

export async function toggleAssist(api: CookControls, button: HTMLElement): Promise<void> {
  await ready;
  if (api.open && api.dialog) ui!.toggle(api.dialog, button);
}

function setup(page: AssistPage, steps: StepText[], mine: Ing[], home: HTMLElement) {
  const rows = rowsOf(swap, (i) => ({ bg: lines!.bg?.[i]?.n ?? mine[i]?.n ?? '', en: lines!.en?.[i]?.n ?? mine[i]?.n ?? '' }));
  const now = (): State => ({ step: cook?.at ?? null, servings: getServings(), base, swaps: validSwaps(activeSwaps(recipeId), rows) });
  const ctx = (state: State): Ctx => ({ l: locale, page, steps, ings: mine, swap, state });
  const stamp = (s: State) => JSON.stringify([s.step, s.servings, s.swaps.map((y) => [y.i, y.id])]);
  const describe = (s: State) => [tAssist.n(locale, 'state.portions', s.servings), s.step === null ? x('state.nostep') : x('state.step', { n: s.step + 1 }), ...(s.swaps.length ? [tAssist.n(locale, 'state.swaps', s.swaps.length)] : [])].join(', ');

  // Връзките от отговорите сочат редове, които в страницата нямат адрес
  root?.querySelectorAll('[data-ing]').forEach((li, i) => { li.id ||= `produkt-${i + 1}`; });
  const lead = document.querySelector('.recipe-lead'), al = document.querySelector('.allergens'); if (lead) lead.id ||= 'uvod'; if (al) al.id ||= 'alergeni';
  const PLACE: Record<string, string> = { about: 'uvod', mise: 'sastavki', technique: 'h-chef', temperature: 'h-chef', balance: 'h-chef', tips: 'h-tips', mistakes: 'h-tips', swaps: 'h-tips', plating: 'h-serve', serving: 'h-serve', storage: 'h-serve', allergens: 'alergeni' };

  // ---------- изглед ----------
  const status = el('p', { className: 'sr-only' }); status.setAttribute('role', 'status');
  const log = el('div', { className: 'as-log' }); log.setAttribute('role', 'group'); log.setAttribute('aria-label', x('log'));
  const clear = el('button', { type: 'button', className: 'link-btn as-clear', textContent: x('clear'), hidden: true });
  const input = el('input', { type: 'search', id: 'as-q', maxLength: MAX_QUESTION, autocomplete: 'off', enterKeyHint: 'search' }); input.setAttribute('aria-describedby', 'as-hint as-error');
  const error = el('p', { className: 'as-error', id: 'as-error' }); error.setAttribute('role', 'alert');
  const form = el('form', { className: 'as-form', noValidate: true }, el('label', { htmlFor: 'as-q', textContent: x('input') }), input, el('button', { type: 'submit', className: 'btn small', textContent: x('send') }), el('p', { className: 'as-hint', id: 'as-hint', textContent: x('input.hint') }), error);
  const quick = el('div', { className: 'as-quick' }); quick.setAttribute('role', 'group'); quick.setAttribute('aria-label', x('quick'));
  for (const intent of ['technique', 'next', 'swap', 'quantity'] as const) { const b = el('button', { type: 'button', className: 'as-chip', textContent: x(`q.${intent}`) }); b.addEventListener('click', () => put({ text: x(`q.${intent}`), intent })); quick.append(b); }
  const box = el('div', { className: 'as' }, el('p', { className: 'as-tag', textContent: x('tag.rules') }), quick, form, el('p', { className: 'as-about', textContent: home.dataset.about ?? x('about') }), status, log, clear);
  let shown: { box: HTMLElement; ask: Ask; state: State; old: HTMLElement; note: HTMLElement }[] = [];

  function link(ref: Ref): (Node | string)[] {
    if (ref.k === 'step') {
      const a = el('a', { href: `#stapka-${ref.n}`, textContent: x('ref.step', { n: ref.n }) });
      a.addEventListener('click', (e) => { if (!inCook()) return; e.preventDefault(); cook!.go(ref.n - 1); cook!.dialog!.querySelector<HTMLElement>('.ck-main')!.focus(); });
      return [a];
    }
    const id = ref.k === 'row' ? `produkt-${ref.i + 1}` : ref.k === 'part' ? PLACE[ref.p] : '', name = ref.k === 'row' ? x('ref.row') : ref.k === 'part' ? x(`ref.${ref.p}`) : ref.name;
    const url = ref.k === 'link' ? ref.url : id && document.getElementById(id) ? `#${id}` : '';
    // В режима „готвене“ тези места са под прозореца: показва се само откъде е редът
    const text = el('span', { textContent: name }); if (!url) return [text];
    text.dataset.cooking = ''; return [el('a', { href: url, textContent: name, data: { page: '' } }), text];
  }
  const part = (p: Part) => el('li', {}, el('span', { textContent: `${p.text} ` }), ...(p.ref ? link(p.ref) : []));
  const block = (title: Key, parts: readonly Part[]) => parts.length > 0 && el('div', {}, el('h4', { textContent: x(title) }), el('ul', {}, ...parts.map(part)));

  function put(ask: Ask): void {
    error.textContent = ''; input.removeAttribute('aria-invalid');
    const state = now(), a = answer(ctx(state), ask), again = el('button', { type: 'button', className: 'link-btn', textContent: x('old.again') });
    const note = el('span'), old = el('p', { className: 'as-old', hidden: true }, note, ' ', again), title = el('h3', { textContent: ask.text, tabIndex: -1 });
    const choices = a.choices.length > 0 && el('div', { className: 'as-quick' }, ...a.choices.map((c) => { const b = el('button', { type: 'button', className: 'as-chip', textContent: c.label }); b.addEventListener('click', () => { put(c.ask); focusTop(); }); return b; }));
    const item = el('article', { className: 'as-item', data: { tag: a.tag } }, title, old, el('p', { className: 'as-tag', textContent: x(`tag.${a.tag}`) }),
      ...a.warn.map((w) => el('p', { className: 'as-warn', textContent: w })), a.lead && el('p', { className: 'as-lead', textContent: a.lead }), block('facts', a.facts), block('calc', a.calc),
      a.suggestions.length > 0 && el('div', { className: 'as-beyond' }, el('h4', { textContent: x('suggestions') }), el('p', { className: 'as-note', textContent: x('suggestions.note') }), el('ul', {}, ...a.suggestions.map(part))),
      choices, ...a.notes.map((n) => el('p', { className: 'as-note', textContent: n })));
    const entry = { box: item, ask, state, old, note };
    again.addEventListener('click', () => { remove(entry); put(ask); focusTop(); });
    log.prepend(item); shown.unshift(entry); while (shown.length > KEEP) remove(shown[shown.length - 1]!);
    clear.hidden = false; status.textContent = [x('asked', { q: ask.text }), a.warn[0], a.lead].filter(Boolean).join(' ');
    document.dispatchEvent(new CustomEvent<Shown>('assist:answered', { detail: { box: item, ask, answer: a, state, v: page.v } }));
  }
  const focusTop = () => log.querySelector<HTMLElement>('h3')?.focus();
  function remove(e: (typeof shown)[number]): void { e.box.remove(); shown = shown.filter((y) => y !== e); }

  // Старите отговори важат за състоянието, в което са дадени: порции, стъпка и замени
  function mark(): void {
    const s = now(), key = stamp(s);
    for (const e of shown) {
      const same = stamp(e.state) === key; e.old.hidden = same; e.box.classList.toggle('is-old', !same);
      if (!same) e.note.textContent = x('old', { then: describe(e.state), now: describe(s) });
    }
  }
  for (const type of ['recipe:scaled', 'recipe:swapped', 'cook:step', 'cook:open', 'cook:close', 'cook:finished', 'visibilitychange']) document.addEventListener(type, mark);

  form.addEventListener('submit', (e) => {
    e.preventDefault(); const text = input.value.replace(/\s+/g, ' ').trim();
    if (!text || text.length > MAX_QUESTION) { error.textContent = text ? x('long', { n: MAX_QUESTION }) : x('empty'); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    put({ text }); input.value = '';
  });
  clear.addEventListener('click', () => { shown = []; log.replaceChildren(); clear.hidden = true; status.textContent = x('cleared'); document.dispatchEvent(new CustomEvent('assist:cleared')); input.focus(); });

  // ---------- режим „готвене“: същият блок се мести в прозореца и се връща ----------
  let inside: HTMLElement | null = null, button: HTMLElement | null = null;
  const inCook = () => !!inside && !inside.hidden && !!cook?.open;
  const leave = () => { if (!inside) return; inside.hidden = true; button?.setAttribute('aria-expanded', 'false'); box.classList.remove('in-cook'); home.replaceChildren(box); };
  document.addEventListener('cook:close', leave);
  return {
    show: () => { if (!inCook()) home.replaceChildren(box); },
    toggle(dlg: HTMLDialogElement, from: HTMLElement) {
      button = from;
      if (inCook()) { leave(); from.focus(); return; }
      inside ??= dlg.querySelector('.ck-main')!.appendChild(el('section', { id: 'ck-assist-panel', className: 'ck-assist-panel', hidden: true, tabIndex: -1 }, el('h3', { textContent: x('title') })));
      inside.setAttribute('aria-label', x('title')); inside.append(box); box.classList.add('in-cook'); inside.hidden = false; from.setAttribute('aria-expanded', 'true');
      inside.scrollIntoView({ block: 'start' }); inside.focus({ preventScroll: true });
    },
  };
}
