// Страницата за търсене. Обикновена дума („мусака“) се търси направо в Pagefind, както винаги. Заявка с условия („пиле до 30 минути без гъби“)
// се разбира от src/lib/search/parse.ts, проверява се по съставките (match.ts) и показва махаеми етикети и защо е всеки резултат.
// Адресът пази заявката и филтрите: докато се пише, записът се сменя на място; Enter, филтър или етикет е нова стъпка за „Назад“.
import { formatMinutes } from '../i18n';
import { locale, tc } from '../i18n/client';
import { tSearch } from '../i18n/features/search';
import { checkText, chipLabel, whyText } from '../lib/search/describe';
import type { Hit, Manual } from '../lib/search/match';
import { parse, swap, without, type Parsed } from '../lib/search/parse';
import { stem, wordsOf } from '../lib/search/vocab';
import type { CuisineName } from '../lib/search/types';
import { flip } from './flip';
import type { KitchenRecipe } from './kitchen-data';
import { loadSearch, type SearchData } from './search-data';
import { searchState } from './search-state';

type Mode = 'auto' | 'words' | 'smart';
type Card = { url: string; title: string; image?: string; facts: string[]; excerpt?: string; hit?: Hit<KitchenRecipe> };
const ts = (key: Parameters<typeof tSearch>[1], p?: Record<string, string | number>) => tSearch(locale, key, p);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = document.querySelector<HTMLFormElement>('[data-search-form]')!;
const input = $<HTMLInputElement>('q'), clearBtn = $<HTMLButtonElement>('search-clear'), box = $<HTMLFieldSetElement>('search-filters'), panel = $<HTMLDetailsElement>('filters-panel');
const countEl = $('filters-count'), resetBtn = $<HTMLButtonElement>('filters-reset'), status = $('search-status'), list = $('search-results'), withoutNote = $('search-without');
const terms = $('search-terms'), chips = $('search-chips'), asks = $('search-asks'), zero = $('search-zero');
const selects = [...box.querySelectorAll<HTMLSelectElement>('select[data-filter]')];
const cuisines: CuisineName[] = JSON.parse($('search-cuisines').textContent || '[]');
const PAGE = 30, TIME = ['search.time.1', 'search.time.2', 'search.time.3', 'search.time.4'].map((k) => tc(k as any));
const timeLabel = (bucket: string) => TIME[Number(bucket.slice(1)) - 1] ?? bucket;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const button = (text: string, act: () => void, cls = 'btn secondary small') => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };

// На широк екран филтрите са отворени; на телефон са сгънати под „Филтри“, за да не избутват резултатите.
// Състоянието преди скрипта е в CSS (.filters-panel), за да не подскача страницата.
panel.open = matchMedia('(min-width: 48rem)').matches;
panel.dataset.ready = '';

let mode: Mode = 'auto';
let pagefind: any = null, allFilters: Record<string, Record<string, number>> = {};
let data: SearchData | undefined;
let timer: number | undefined;
let seq = 0; // отхвърля закъснели отговори

async function loadPagefind() {
  if (pagefind) return pagefind;
  const url = '/pagefind/pagefind.js', pf = await import(/* @vite-ignore */ url);
  // Отделен индекс за всеки език: български заявки търсят в българския текст, английски – в английския
  await pf.options({ baseUrl: '/', language: locale });
  allFilters = await pf.filters(); // без това първото търсене връща празни филтри
  return (pagefind = pf);
}

// ---- Адрес и „Назад“ ----
const activeFilters = (): Manual => Object.fromEntries(selects.filter((s) => s.value).map((s) => [s.dataset.filter!, s.value]));
function address(): string {
  const p = new URLSearchParams(), q = input.value.trim();
  if (q) p.set('q', q);
  if (q && mode !== 'auto') p.set('mode', mode);
  for (const [k, v] of Object.entries(activeFilters())) p.set(k, v as string);
  const qs = p.toString();
  return qs ? `?${qs}` : location.pathname;
}
let typing = false; // започнато писане: следващите букви сменят същата стъпка
function remember(step: boolean) {
  const url = address();
  if (url === (location.search || location.pathname)) { if (step) typing = false; return; }
  if (step || !typing) history.pushState(null, '', url); else history.replaceState(null, '', url);
  typing = !step;
}
function fromAddress() {
  const p = new URLSearchParams(location.search), m = p.get('mode');
  mode = m === 'words' || m === 'smart' ? m : 'auto';
  input.value = p.get('q') ?? '';
  for (const s of selects) { const v = p.get(s.dataset.filter!) ?? ''; if (v && ![...s.options].some((o) => o.value === v)) s.add(new Option(v, v)); s.value = v; }
  typing = false;
}

// ---- Показване ----
/** Само <mark> и текст от откъса; всичко останало се игнорира */
function excerptNodes(html: string): Node[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.body.childNodes].map((n) => ((n as Element).tagName === 'MARK' ? el('mark', '', n.textContent ?? '') : document.createTextNode(n.textContent ?? '')));
}
function card(d: Card) {
  const li = el('li', 'result');
  li.dataset.url = d.url;
  const media = el('span', 'result-media frame frame-card'), photo = el('span', 'photo'), img = el('img'); // рамка като в Photo.astro
  media.dataset.frame = 'card'; media.append(photo); photo.append(img);
  img.alt = ''; img.width = 96; img.height = 96; img.loading = 'lazy';
  if (d.image) img.src = d.image; else media.hidden = true;
  const body = el('div'), h = el('h2'), a = el('a', '', d.title);
  a.href = d.url; h.append(a); body.append(h);
  if (d.facts.length) body.append(el('p', 'result-meta', d.facts.join(' · ')));
  if (d.hit) {
    const why = d.hit.v.why.map((w) => whyText(locale, w, cuisines));
    if (why.length) { const p = el('p', 'result-why'); p.append(el('span', 'result-why-label', ts('why')), ` ${why.join('; ')}.`); body.append(p); }
    for (const c of d.hit.v.checks.slice(0, 4)) body.append(el('p', 'result-check', checkText(locale, c)));
  } else if (d.excerpt) { const p = el('p'); p.append(...excerptNodes(d.excerpt)); body.append(p); }
  li.append(media, body);
  return li;
}
const own = (h: Hit<KitchenRecipe>): Card => ({ url: h.r.u, title: h.r.n, image: h.r.im?.[0], facts: [h.r.c, formatMinutes(locale, h.r.m), data!.index.r[h.r.i][4][2]].filter(Boolean), hit: h });
const found = (d: any, hit?: Hit<KitchenRecipe>): Card => ({ url: d.url, title: d.meta?.title ?? d.url, image: d.meta?.image, facts: [d.meta?.category, d.meta?.time, d.meta?.difficulty].filter(Boolean), excerpt: d.excerpt, hit });
function show(cards: Card[], total: number) {
  flip(() => list.querySelectorAll<HTMLElement>(':scope > li'), (li) => li.dataset.url!, () => list.replaceChildren(...cards.map(card)));
  list.dataset.ready = '';
  list.removeAttribute('aria-busy');
  if (total) status.textContent = total > PAGE ? tc('search.showing', { shown: PAGE, n: total }) : tc('search.found', { n: total });
}

/** Попълва падащите списъци с налични стойности и брой рецепти; запазва избора */
function fillFilters(avail: Record<string, Record<string, number>>, keep: Manual) {
  const n = Object.keys(keep).length;
  countEl.textContent = n ? `(${n})` : '';
  if (n) panel.open = true; // избраните филтри (напр. от споделен адрес) винаги се виждат
  for (const s of selects) {
    const name = s.dataset.filter as keyof Manual, src = avail[name] && Object.keys(avail[name]).length ? avail[name] : allFilters[name] ?? {};
    const values = Object.entries(src).filter(([, k]) => k > 0);
    if (name === 'time') values.sort((a, b) => TIME.indexOf(a[0]) - TIME.indexOf(b[0])); else values.sort((a, b) => a[0].localeCompare(b[0], locale));
    const cur = keep[name] ?? '';
    s.replaceChildren(new Option(tc('search.filter.any'), ''));
    for (const [v, k] of values) s.add(new Option(`${v} (${k})`, v));
    if (cur && !values.some(([v]) => v === cur)) s.add(new Option(cur, cur)); // избор без резултати остава видим
    s.value = cur;
    s.closest('.search-filter')!.toggleAttribute('hidden', values.length === 0 && !cur);
  }
  panel.hidden = selects.every((s) => s.closest('.search-filter')!.hasAttribute('hidden')); // при нула резултати няма какво да се избира
}

/** Нова заявка от бутон на страницата */
function go(q: string, next: Mode = mode) { input.value = q; mode = next; void run('step'); }

function showChips(p: Parsed) {
  const focused = document.activeElement?.closest<HTMLElement>('[data-chip]'), at = focused ? [...chips.querySelectorAll('[data-chip]')].indexOf(focused) : -1;
  terms.hidden = p.plain || !p.chips.length;
  const order = ['include', 'text', 'dish', 'cuisine', 'diet', 'exclude', 'max', 'min', 'servings', 'difficulty', 'method', 'notMethod'];
  const sorted = [...p.chips].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  chips.replaceChildren(...(terms.hidden ? [] : sorted).map((c) => {
    const li = el('li'), name = chipLabel(locale, c, p, cuisines), b = button('', () => { go(without(p, c.key), mode === 'auto' && p.chips.length > 1 ? 'smart' : mode); if (!chips.children.length) input.focus(); }, 'search-chip');
    b.dataset.chip = c.key; b.dataset.kind = c.kind; b.setAttribute('aria-label', ts('chips.off', { name }));
    const x = el('span', 'search-chip-x', '×'); x.setAttribute('aria-hidden', 'true');
    b.append(el('span', '', name), x); li.append(b);
    return li;
  }));
  if (!terms.hidden) { const li = el('li'); li.append(button(ts('words.go'), () => go(input.value.trim(), 'words'), 'search-link')); chips.append(li); }
  // след махане с клавиатура фокусът остава при съседния етикет
  if (at >= 0) (chips.querySelectorAll<HTMLElement>('[data-chip]')[Math.min(at, chips.querySelectorAll('[data-chip]').length - 1)] ?? input).focus();
}
const askLine = (text: string, act?: [string, () => void]) => { const p = el('p', 'search-ask'); p.append(text); if (act) p.append(' ', button(act[0], act[1], 'search-link')); return p; };
function showAsks(p: Parsed) {
  const out: HTMLElement[] = [];
  if (p.plain) {
    if (mode === 'words' && !parse(p.q, { locale, cuisines, vocab: data?.vocab }).plain) out.push(askLine(ts('words.note'), [ts('soft.go'), () => go(p.q, 'auto')]));
    else if (p.soft && mode === 'auto') out.push(askLine(ts('soft'), [ts('soft.go'), () => go(p.q, 'smart')]));
  } else for (const a of p.uncertain) {
    const text = ts(`a.${a.kind}`, { word: a.word ?? '', to: a.to ?? '' });
    out.push(a.kind === 'spelling' ? askLine(text, [ts('words.go'), () => go(p.q, 'words')]) : askLine(text, a.alt ? [a.alt, () => go(a.alt!)] : undefined));
  }
  asks.replaceChildren(...out); asks.hidden = !out.length;
}
function showNotes(p: Parsed) {
  const notes = [...(p.exclude.length ? [tc('search.without', { names: p.exclude.map((t) => t.label).join(', ') })] : []), ...(p.diet ? [ts('diet.note')] : [])];
  withoutNote.hidden = !notes.length; withoutNote.textContent = notes.join(' ');
}
/** Нула резултати: какво да се промени. „Без …“ е отделно и никога не се маха само. */
function showZero(p: Parsed, manual: Manual) {
  const options = data!.matcher.relax(p, manual), name = (key: string) => { const c = p.chips.find((x) => x.key === key); return c ? chipLabel(locale, c, p, cuisines) : key; };
  const act = (o: (typeof options)[number]): [string, () => void] => {
    const n = o.value ?? 0, next: Mode = mode === 'auto' ? 'smart' : mode;
    if (o.kind === 'max') return [ts('zero.max', { t: formatMinutes(locale, n) }), () => go(swap(p, 'max', ts('q.max', { n })), next)];
    if (o.kind === 'min') return [ts('zero.min', { t: formatMinutes(locale, n) }), () => go(swap(p, 'min', ts('q.min', { n })), next)];
    if (o.kind === 'servings') return [tSearch.n(locale, 'zero.servings', n), () => go(swap(p, 'servings', ts('q.servings', { n })), next)];
    if (o.kind === 'filters') return [ts('zero.filters'), clearFilters];
    return [ts('zero.drop', { name: name(o.key) }), () => go(without(p, o.key), next)];
  };
  const row = (o: typeof options) => { const d = el('div', 'actions'); d.append(...o.map((x) => { const [text, f] = act(x), b = button(text, f); b.dataset.option = x.key; return b; })); return d; };
  if (p.text) options.unshift({ key: 'text', kind: 'drop' });
  const soft = options.filter((o) => o.kind !== 'exclude'), hard = options.filter((o) => o.kind === 'exclude');
  zero.replaceChildren(el('h2', 'search-zero-title', ts('zero.title')), ...(soft.length ? [row(soft)] : []), ...(hard.length ? [el('p', '', ts('zero.ex')), row(hard)] : []), ...(options.length ? [] : [el('p', '', ts('zero.none'))]));
  zero.hidden = false;
}
function failed(text: string) {
  list.replaceChildren(); list.dataset.ready = ''; list.removeAttribute('aria-busy'); // без проверка няма резултати
  status.textContent = text;
  zero.replaceChildren(el('p', '', text), button(ts('retry'), () => void run('keep'))); zero.hidden = false;
}

// ---- Търсене ----
async function run(how: 'type' | 'step' | 'keep' = 'type') {
  clearTimeout(timer);
  const q = input.value.trim(), manual = activeFilters();
  if (!q) mode = 'auto';
  clearBtn.hidden = !q;
  if (how !== 'keep') remember(how === 'step');
  const my = ++seq;
  let p = parse(q, { locale, cuisines, vocab: data?.vocab, mode });
  status.textContent = tc('search.loading');
  list.setAttribute('aria-busy', 'true');
  zero.hidden = true;
  try {
    if (!p.plain && !data) {
      const d = await loadSearch(timeLabel);
      data = d;
      if (my !== seq) return;
      p = parse(q, { locale, cuisines, vocab: d.vocab, mode });
    }
  } catch { if (my === seq) { showChips(p); asks.hidden = true; withoutNote.hidden = true; failed(ts('fail')); } return; }
  searchState.parsed = p; searchState.manual = manual;
  try { await (p.plain ? plain(p, manual, my) : smart(p, manual, my)); } catch { if (my === seq) { pagefind = null; failed(tc('search.unavailable')); } }
}

async function plain(p: Parsed, manual: Manual, my: number) {
  const q = p.q, pf = await loadPagefind();
  // Без дума – азбучен списък по заглавие; с дума – по значимост. Филтрите се прилагат и в двата случая.
  let res = await pf.search(q || null, { filters: manual, ...(q ? {} : { sort: { title: 'asc' } }) });
  // „тиквите“ не се среща така в рецептите – второ търсене по основата на думите
  if (q && !res.results.length && mode !== 'words') { const s = wordsOf(q).map(stem).join(' '); if (s && s !== q.toLowerCase()) res = await pf.search(s, { filters: manual }); }
  if (my !== seq) return;
  const rows = await Promise.all(res.results.slice(0, PAGE).map((r: any) => r.data()));
  if (my !== seq) return;
  fillFilters(res.filters ?? {}, manual);
  showChips(p); showAsks(p); showNotes(p);
  show(rows.map((d) => found(d)), res.results.length);
  if (res.results.length) return;
  status.textContent = Object.keys(manual).length ? tc('search.none.filters') : q ? tc('search.none', { q }) : tc('search.browse');
  if (!q) return;
  // „мусъка“ → „Може би имахте предвид: мусака“
  try { data ??= await loadSearch(timeLabel); } catch { return; }
  if (my !== seq) return;
  const { fixed } = parse(q, { locale, cuisines, vocab: data.vocab });
  if (fixed.toLowerCase() !== q.toLowerCase()) { asks.prepend(askLine(ts('did'), [fixed, () => go(fixed, 'auto')])); asks.hidden = false; }
}

async function smart(p: Parsed, manual: Manual, my: number) {
  const m = data!.matcher, hits = m.search(p, manual);
  let cards: Card[], total = hits.length, shown = hits;
  if (p.text && hits.length) {
    // думите извън условията се търсят в целия текст, но само сред рецептите, които отговарят; несигурните – след сигурните
    const pf = await loadPagefind(), byUrl = new Map(hits.map((h) => [h.r.u, h])), s = wordsOf(p.text).map(stem).join(' ');
    const find = async (set: typeof hits) => {
      if (!set.length) return [];
      const filters = { id: { any: set.map((h) => h.r.i) } };
      let r = await pf.search(p.text, { filters }); if (!r.results.length && s) r = await pf.search(s, { filters });
      return r.results;
    };
    const res = [...await find(hits.filter((h) => h.v.sure)), ...await find(hits.filter((h) => !h.v.sure))];
    if (my !== seq) return;
    const rows = await Promise.all(res.slice(0, PAGE).map((r: any) => r.data()));
    if (my !== seq) return;
    cards = rows.flatMap((d: any) => { const h = byUrl.get(d.url); return h ? [found(d, h)] : []; });
    total = res.length; if (!total) shown = [];
  } else cards = hits.slice(0, PAGE).map(own);
  fillFilters(m.counts(shown), manual);
  showChips(p); showAsks(p); showNotes(p);
  show(cards, total);
  if (!total) { status.textContent = ts('zero'); showZero(p, manual); }
}

function clearFilters() { for (const s of selects) s.value = ''; void run('step'); }
form.addEventListener('submit', (e) => { e.preventDefault(); void run('step'); });
input.addEventListener('input', () => { clearTimeout(timer); if (mode !== 'auto') mode = 'auto'; timer = window.setTimeout(() => void run('type'), 250); });
clearBtn.addEventListener('click', () => { go('', 'auto'); input.focus(); });
for (const s of selects) s.addEventListener('change', () => void run('step'));
resetBtn.addEventListener('click', clearFilters);
addEventListener('popstate', () => { fromAddress(); void run('keep'); });
fromAddress();
void run('keep'); // страницата показва филтрите и пълния списък веднага щом индексът е наличен
