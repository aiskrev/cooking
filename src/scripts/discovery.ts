// Откриване на рецепти (страница „Категории и етикети“): автодовършване по истинския индекс, филтри със състояние в адреса,
// резултати, долен лист на телефон и указател на етикетите. Всичко е прогресивно подобрение: без този скрипт страницата остава
// четима, а търсачката е обикновена форма към страницата за търсене.
//
// Семантика на филтрите: в една група (напр. продукт) – „ИЛИ“; между групи (напр. кухня и продукт) – „И“; текстът (q) е допълнително „И“.
type Facet = 'dish' | 'cuisine' | 'ingredient' | 'style' | 'technique' | 'diet' | 'season' | 'occasion' | 'difficulty' | 'time';
const FACETS: Facet[] = ['dish', 'cuisine', 'ingredient', 'style', 'technique', 'diet', 'season', 'occasion', 'difficulty', 'time'];
interface Rec { i: string; u: string; n: string; c: string; im?: [string, number, number]; a?: string; f: Record<Facet, string[]>; k: string[]; t: string[]; x: string; d: string; m: number; _b?: string; _n?: string }
interface Opt { id: string; label: string; count: number; href?: string }
interface Index { recipes: Rec[]; facets: Record<Facet, Opt[]>; categories: Array<{ n: string; s: string; c: number }>; tags: Array<{ n: string; s: string; c: number }>; aliases: string[][] }

import { flip } from './flip';
import { scrollBehavior } from './motion-pref';

const root = document.querySelector<HTMLElement>('[data-disc]');
if (root) init(root);

function init(root: HTMLElement) {
  const cfg = JSON.parse(document.getElementById('d-i18n')?.textContent ?? '{}') as { strings: Record<string, string>; dims: Record<string, string>; routes: Record<string, string> };
  const S = cfg.strings, R = cfg.routes;
  const lang = document.documentElement.lang || 'bg';
  const pr = new Intl.PluralRules(lang);
  const fmt = (s: string, p: Record<string, string | number> = {}) => s.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));
  const plural = (key: string, n: number) => fmt(S[`${key}.${pr.select(n) === 'one' ? 'one' : 'other'}`] ?? '', { n });
  const norm = (s: string) => s.toLocaleLowerCase(lang).normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[„“”"'’]/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  const FRAME = '<span class="frame frame-card" data-frame="card"><span class="photo">'; // същата рамка като в Photo.astro

  // ---------- Състояние ----------
  const empty = () => Object.fromEntries(FACETS.map((f) => [f, new Set<string>()])) as Record<Facet, Set<string>>;
  const state = { q: '', sel: empty(), shown: 24 };
  const PAGE = 24;

  // ---------- Данни ----------
  let index: Index | null = null;
  let loading: Promise<Index> | null = null;
  let failed = false;
  const aliasOf = new Map<string, string[]>();
  const load = (): Promise<Index> => {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    failed = false;
    loading = fetch(root.dataset.index!, { headers: { Accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Index>; })
      .then((j) => {
        for (const r of j.recipes) { r._n = norm(r.n); r._b = ` ${norm([r.n, ...r.k, ...r.t, r.c, r.x].join(' '))} `; }
        for (const g of j.aliases) { const n = g.map(norm); for (const w of n) aliasOf.set(w, n); }
        index = j; return j;
      })
      .catch((e) => { failed = true; loading = null; throw e; });
    return loading;
  };

  // ---------- Съвпадение на текст ----------
  const variants = (token: string): string[] => {
    const out = new Set([token]);
    for (const [w, group] of aliasOf) if (w === token || (token.length >= 3 && w.startsWith(token))) group.forEach((x) => out.add(x));
    return [...out];
  };
  const tokensOf = (q: string) => norm(q).split(' ').filter(Boolean).map(variants);
  const textMatch = (r: Rec, toks: string[][]) => toks.every((vs) => vs.some((v) => r._b!.includes(` ${v}`)));
  const passes = (r: Rec, toks: string[][]) => {
    for (const f of FACETS) if (state.sel[f].size && !r.f[f].some((id) => state.sel[f].has(id))) return false;
    return !toks.length || textMatch(r, toks);
  };

  // ---------- Адрес ----------
  const readUrl = () => {
    const p = new URLSearchParams(location.search);
    state.q = (p.get('q') ?? '').slice(0, 120);
    for (const f of FACETS) state.sel[f] = new Set((p.get(f) ?? '').split(',').map((x) => x.trim()).filter(Boolean));
    state.shown = PAGE;
  };
  const writeUrl = (push: boolean) => {
    const p = new URLSearchParams();
    for (const f of FACETS) if (state.sel[f].size) p.set(f, [...state.sel[f]].join(','));
    if (state.q) p.set('q', state.q);
    const qs = p.toString();
    const url = `${location.pathname}${qs ? `?${qs}` : ''}${location.hash && !qs ? '' : ''}`;
    if (url === `${location.pathname}${location.search}`) return;
    history[push ? 'pushState' : 'replaceState'](null, '', url + (qs ? '#rezultati' : ''));
    window.dispatchEvent(new HashChangeEvent('hashchange')); // превключвателят на езика пренася филтрите (?…) на другия език
  };

  // ---------- Елементи ----------
  const $ = <T extends HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector<T>(sel);
  const form = $<HTMLFormElement>('[data-form]'), dlg = $<HTMLDialogElement>('[data-dialog]'), openBtn = $<HTMLButtonElement>('[data-open]'), badge = $('[data-badge]');
  const grid = $<HTMLUListElement>('[data-grid]'), count = $('[data-count]'), chips = $<HTMLUListElement>('[data-chips]');
  const stLoading = $('[data-loading]'), stError = $('[data-error]'), stEmpty = $('[data-empty]'), more = $<HTMLButtonElement>('[data-more]');
  const applyBtn = $<HTMLButtonElement>('[data-apply]'), results = $('#rezultati');

  // ---------- Рендиране на резултатите ----------
  let current: Rec[] = [];
  function render() {
    if (!grid) return;
    if (!index) { stLoading!.hidden = failed; stError!.hidden = !failed; grid.innerHTML = ''; return; }
    stLoading!.hidden = true; stError!.hidden = true;
    const toks = tokensOf(state.q);
    current = index.recipes.filter((r) => passes(r, toks));
    const n = current.length;
    const all = n === index.recipes.length; // общият брой рецепти не се показва, само броят при избран филтър
    count!.textContent = all ? '' : plural('disc.f.found', n);
    stEmpty!.hidden = n > 0;
    const slice = current.slice(0, state.shown);
    const old = new Map([...grid.children].map((li) => [li.querySelector('a')?.getAttribute('href') ?? '', li as HTMLElement]));
    const html = (r: Rec) => `<a class="dres" href="${esc(r.u)}"><span class="dres-media">${FRAME}${r.im ? `<img class="dres-img" src="${esc(r.im[0])}" width="${r.im[1]}" height="${r.im[2]}" alt="" loading="lazy" decoding="async">` : '<span class="dres-img"></span>'}</span></span></span><span class="dres-body"><span class="dres-title">${esc(r.n)}</span><span class="dres-meta">${esc(r.c)}</span></span></a>`;
    // Картите, които остават, са същите елементи – плъзгат се до новото си място, а снимките им не се зареждат наново
    const next = slice.map((r) => { const kept = old.get(r.u); if (kept) return kept; const li = document.createElement('li'); li.innerHTML = html(r); return li; });
    flip(() => grid.querySelectorAll<HTMLElement>(':scope > li'), (li) => li.querySelector('a')!.getAttribute('href')!, () => grid.replaceChildren(...next));
    more!.hidden = current.length <= state.shown;
    // чипове
    const items: Array<{ label: string; remove: () => void }> = [];
    for (const f of FACETS) for (const id of state.sel[f]) {
      const o = index.facets[f]?.find((x) => x.id === id);
      items.push({ label: o?.label ?? id, remove: () => { state.sel[f].delete(id); changed(true); } });
    }
    if (state.q) items.push({ label: `“${state.q}”`, remove: () => { state.q = ''; syncInput(); changed(true); } });
    chips!.hidden = items.length === 0;
    chips!.innerHTML = '';

    for (const it of items) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dchip'; b.setAttribute('aria-label', fmt(S['disc.f.remove'], { name: it.label }));
      b.innerHTML = `<span>${esc(it.label)}</span><span class="dchip-x" aria-hidden="true">×</span>`;
      b.addEventListener('click', it.remove);
      li.appendChild(b); chips!.appendChild(li);
    }
    if (items.length) { const li = document.createElement("li"); li.innerHTML = `<button type="button" class="dchip dchip-clear" data-clear-all>${esc(S["disc.f.clear"])}</button>`; li.firstElementChild!.addEventListener("click", () => { state.sel = empty(); state.q = ""; syncInput(); changed(true); }); chips!.appendChild(li); }
    if (badge) { badge.hidden = items.length === 0; badge.textContent = String(items.length); }
    if (applyBtn) applyBtn.textContent = all ? S['disc.f.apply.all'] : plural('disc.f.apply', n);
  }
  function syncBoxes() {
    form?.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((c) => { c.checked = state.sel[c.name as Facet]?.has(c.value) ?? false; });
  }
  function syncInput() { if (input) { input.value = state.q; clearBtn!.hidden = !state.q; } }
  function changed(push: boolean) { state.shown = PAGE; syncBoxes(); render(); writeUrl(push); }

  // ---------- Филтри: панел ----------
  const desktop = window.matchMedia('(min-width: 64rem)');
  const lockScroll = (on: boolean) => document.documentElement.classList.toggle('disc-lock', on);
  function layout() {
    if (!dlg || !openBtn) return;
    if (desktop.matches) {
      if (dlg.open) dlg.close();
      if (!dlg.open) {
        // show() фокусира първото поле и браузърът превърта страницата дотам – при отваряне на „Категории“ се стигаше до средата.
        // Плавното превъртане се изключва за миг, за да стане скокът веднага, и позицията и фокусът се връщат синхронно.
        const html = document.documentElement, x = window.scrollX, y = window.scrollY;
        html.style.scrollBehavior = 'auto';
        dlg.show();
        (document.activeElement as HTMLElement | null)?.blur?.();
        window.scrollTo(x, y);
        html.style.scrollBehavior = '';
      }
      openBtn.hidden = true; lockScroll(false);
    }
    else { if (dlg.open && !dlg.matches(':modal')) dlg.close(); openBtn.hidden = false; }
  }
  desktop.addEventListener('change', layout);
  openBtn?.addEventListener('click', () => { dlg!.showModal(); lockScroll(true); });
  let skipRestore = false;
  dlg?.addEventListener('close', () => { lockScroll(false); if (!desktop.matches && !skipRestore) openBtn?.focus(); skipRestore = false; });
  // Натискане извън листа: целта е самият dialog (фонът). Натиснатите отметки не се броят – при label/клавиатура координатите им може да са 0,0
  dlg?.addEventListener('click', (e) => { if (e.target !== dlg || !dlg.matches(':modal')) return; const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); });
  $('[data-close]')?.addEventListener('click', () => dlg?.close());
  applyBtn?.addEventListener('click', () => { skipRestore = true; dlg?.close(); results?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); results?.focus({ preventScroll: true }); });
  form?.addEventListener('change', (e) => {
    const c = e.target as HTMLInputElement; if (c.type !== 'checkbox') return;
    const set = state.sel[c.name as Facet]; if (!set) return;
    c.checked ? set.add(c.value) : set.delete(c.value);
    ensureThen(() => changed(true));
  });
  root.querySelectorAll('[data-clear-all]').forEach((b) => b.addEventListener('click', () => { state.sel = empty(); state.q = ''; syncInput(); changed(true); }));
  more?.addEventListener('click', () => { state.shown += PAGE; render(); });
  $('[data-retry]')?.addEventListener('click', () => ensureThen(() => render()));

  function ensureThen(fn: () => void) {
    if (index) return fn();
    render();
    load().then(fn).catch(() => { render(); });
  }

  // ---------- Търсачка с автодовършване ----------
  const sform = $<HTMLFormElement>('[data-dsearch]');
  const input = $<HTMLInputElement>('#ds-input'), list = $<HTMLElement>('#ds-list'), clearBtn = $<HTMLButtonElement>('[data-clear]'), status = $('[data-status]');
  let seq = 0, timer = 0, active = -1;
  type Sug = { group: string; label: string; sub?: string; thumb?: string; href: string; act: () => void };
  const facetHref = (f: Facet, id: string) => `${R.categories}?${f}=${encodeURIComponent(id)}#rezultati`;
  const closeList = () => { if (!list || !input) return; list.hidden = true; list.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  function setActive(i: number) {
    const opts = list ? [...list.querySelectorAll<HTMLElement>('[role=option]')] : [];
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    input!.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  }
  function build(q: string): Sug[] {
    const idx = index!, toks = tokensOf(q); const out: Sug[] = []; if (!toks.length) return out;
    const nq = norm(q);
    const rank = (r: Rec) => (r._n!.startsWith(nq) ? 0 : r._n!.includes(nq) ? 1 : 2);
    const recs = idx.recipes.filter((r) => textMatch(r, toks)).sort((a, b) => rank(a) - rank(b)).slice(0, 5);
    for (const r of recs) out.push({ group: 'disc.g.recipes', label: r.n, sub: r.c, thumb: r.im?.[0], href: r.u, act: () => { location.href = r.u; } });
    // продукти (по имената на съставките)
    const names = new Map<string, number>();
    for (const r of idx.recipes) for (const k of r.k) if (norm(k).split(' ').some((w) => w.startsWith(nq)) || norm(k).includes(nq)) names.set(k, (names.get(k) ?? 0) + 1);
    for (const [name, n] of [...names].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).slice(0, 4))
      out.push({ group: 'disc.g.ingredients', label: name, sub: plural('category.count', n), href: `${R.categories}?q=${encodeURIComponent(name)}#rezultati`, act: () => { state.q = name; syncInput(); changed(true); jump(); } });
    const facetGroups: Array<[Facet, string]> = [['dish', 'disc.g.dishes'], ['cuisine', 'disc.g.cuisines'], ['style', 'disc.g.styles'], ['technique', 'disc.g.techniques'], ['ingredient', 'disc.g.ingredients']];
    for (const [f, g] of facetGroups) for (const o of idx.facets[f]) if (norm(o.label).split(' ').some((w) => w.startsWith(nq)) || norm(o.label).startsWith(nq)) out.push({ group: g, label: o.label, sub: plural('category.count', o.count), href: facetHref(f, o.id), act: () => { state.sel[f].add(o.id); changed(true); jump(); } });
    for (const c of idx.categories) if (norm(c.n).startsWith(nq) || norm(c.n).includes(nq)) out.push({ group: 'disc.g.categories', label: c.n, sub: plural('category.count', c.c), href: `${R.categories}${c.s}/`, act: () => { location.href = `${R.categories}${c.s}/`; } });
    for (const tg of idx.tags.filter((x) => norm(x.n).startsWith(nq) || norm(x.n).split(' ').some((w) => w.startsWith(nq))).sort((a, b) => b.c - a.c).slice(0, 4)) out.push({ group: 'disc.g.tags', label: tg.n, sub: String(tg.c), href: `${R.tags}${tg.s}/`, act: () => { location.href = `${R.tags}${tg.s}/`; } });
    return out;
  }
  function showList(items: Sug[], q: string, msg?: string) {
    if (!list || !input) return;
    let html = ''; let n = 0; let last = '';
    if (msg) html = `<p class="dsg-msg">${msg}</p>`;
    else if (!items.length) html = `<p class="dsg-msg">${esc(fmt(S['disc.search.none'], { q }))}</p>`;
    else {
      for (const it of items) {
        if (it.group !== last) { html += `<div class="dsg-title" role="presentation">${esc(S[it.group])}</div>`; last = it.group; }
        html += `<a class="dsg-opt" role="option" id="dso-${n}" aria-selected="false" href="${esc(it.href)}" data-i="${n}">${it.thumb ? `<span class="dsg-thumb frame frame-thumb" data-frame="thumb"><img src="${esc(it.thumb)}" alt="" width="40" height="40" loading="lazy"></span>` : ''}<span class="dsg-main">${esc(it.label)}</span>${it.sub ? `<span class="dsg-sub">${esc(it.sub)}</span>` : ''}</a>`;
        n++;
      }
      html += `<a class="dsg-opt" role="option" id="dso-${n}" aria-selected="false" href="${esc(`${R.categories}?q=${encodeURIComponent(q)}#rezultati`)}" data-i="${n}" data-all><span class="dsg-main">${esc(fmt(S['disc.search.all'], { q }))}</span></a>`;
      items = [...items, { group: '', label: q, href: '', act: () => { state.q = q; changed(true); jump(); } }];
    }
    list.innerHTML = html; list.hidden = false; input.setAttribute('aria-expanded', 'true'); active = -1;
    list.querySelectorAll<HTMLElement>('.dsg-opt').forEach((el) => el.addEventListener('click', (e) => {
      const it = items[Number(el.dataset.i)]; if (!it) return;
      e.preventDefault(); closeList(); it.act();
    }));
    (list as any)._items = items;
    if (status) status.textContent = msg ? '' : plural('disc.search.count', Math.max(0, n));
  }
  const jump = () => { closeList(); results?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); };
  function suggest() {
    const q = input!.value.trim(); const my = ++seq; clearBtn!.hidden = !input!.value;
    if (q.length < 1) { closeList(); return; }
    if (!index) {
      showList([], q, esc(S['disc.search.loading']));
      load().then(() => { if (my === seq) showList(build(q), q); }).catch(() => { if (my === seq) showList([], q, `${esc(S['disc.search.error'])}<button type="button" class="dbtn dbtn-ghost" data-sretry>${esc(S['disc.search.retry'])}</button>`); list!.querySelector('[data-sretry]')?.addEventListener('click', () => suggest()); });
      return;
    }
    showList(build(q), q);
  }
  input?.addEventListener('input', () => { window.clearTimeout(timer); timer = window.setTimeout(suggest, 220); clearBtn!.hidden = !input.value; });
  input?.addEventListener('focus', () => { void load().catch(() => {}); });
  input?.addEventListener('keydown', (e) => {
    const open = !list!.hidden;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) suggest(); else setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) setActive(active - 1); }
    else if (e.key === 'Home' && open && active >= 0) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && open && active >= 0) { e.preventDefault(); setActive(-1); }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); closeList(); } else if (input.value) { input.value = ''; clearBtn!.hidden = true; } }
    else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); const items = (list as any)._items as Sug[]; items[active]?.act(); closeList(); }
    else if (e.key === 'Tab') closeList();
  });
  document.addEventListener('click', (e) => { if (sform && !sform.contains(e.target as Node)) closeList(); });
  clearBtn?.addEventListener('click', () => { input!.value = ''; clearBtn.hidden = true; closeList(); if (state.q) { state.q = ''; changed(true); } input!.focus(); });
  sform?.addEventListener('submit', (e) => {
    if (failed) return; // без индекс – обикновено търсене на страницата за търсене
    e.preventDefault(); window.clearTimeout(timer); seq++; closeList();
    state.q = input!.value.trim().slice(0, 120); clearBtn!.hidden = !state.q;
    ensureThen(() => { changed(true); jump(); });
  });

  // ---------- Указател на етикетите ----------
  const tagRoot = $('[data-dtags]');
  if (tagRoot) {
    const tq = $<HTMLInputElement>('[data-tagq]', tagRoot), types = $<HTMLElement>('[data-types]', tagRoot), nomatch = $('[data-nomatch]', tagRoot);
    types!.hidden = false;
    const apply = () => {
      const q = norm(tq?.value ?? ''); const ty = (tagRoot.querySelector<HTMLInputElement>('input[name=tt]:checked')?.value) ?? '';
      let any = false;
      tagRoot.querySelectorAll<HTMLElement>('[data-letter]').forEach((sec) => {
        let vis = 0;
        sec.querySelectorAll<HTMLElement>('li').forEach((li) => { const ok = (!q || norm(li.dataset.name ?? '').includes(q)) && (!ty || li.dataset.type === ty); li.hidden = !ok; if (ok) vis++; });
        sec.hidden = vis === 0; if (vis) any = true;
      });
      tagRoot.querySelectorAll<HTMLAnchorElement>('.dtags-letters a').forEach((a) => { const t = tagRoot.querySelector<HTMLElement>(a.getAttribute('href')!); a.hidden = !!t?.hidden; });
      nomatch!.hidden = any;
    };
    tq?.addEventListener('input', () => { const d = tagRoot.querySelector('details'); if (d && !d.open) d.open = true; apply(); });
    tagRoot.querySelectorAll('input[name=tt]').forEach((r) => r.addEventListener('change', apply));
  }

  // ---------- Старт ----------
  root.dataset.ready = '';
  readUrl(); syncInput(); syncBoxes(); layout();
  const hasState = !!state.q || FACETS.some((f) => state.sel[f].size);
  render();
  if (hasState) { load().then(() => { syncBoxes(); render(); if (location.hash === '#rezultati') results?.scrollIntoView({ block: 'start' }); }).catch(() => render()); }
  else { const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 600)); idle(() => { load().then(() => render()).catch(() => {}); }); if (stLoading) stLoading.hidden = false; }
  window.addEventListener('popstate', () => { readUrl(); syncInput(); syncBoxes(); ensureThen(() => render()); });
}
