// Картата на света (F11): избор, филтри, споделим адрес, история и SVG от собствените данни. Списъкът в HTML е източникът –
// скриптът само го филтрира и копира от него; без карта (липсваща или грешна) всичко останало работи.
import { centerOn, clampBox, matches, nearest, parseState, toQuery, zoomBy, type Box, type State } from '../lib/worldmap/core';

const root = document.querySelector<HTMLElement>('[data-wm]');
if (root) init(root);

function init(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const form = $<HTMLFormElement>('[data-wm-form]'), status = $('[data-wm-status]'), picked = $('[data-wm-picked]'), body = $('[data-wm-picked-body]');
  const mapBox = $('[data-wm-map]'), frame = $('[data-wm-frame]'), wait = $('[data-wm-wait]'), fail = $('[data-wm-fail]');
  const items = [...root.querySelectorAll<HTMLElement>('[data-wm-item]')];
  const byId = new Map(items.map((li) => [li.dataset.wmItem!, li]));
  const names: Record<string, string> = JSON.parse(root.dataset.wmNames!);
  const cuisinesOf = (code: string) => items.filter((li) => li.dataset.wmCountries!.split(' ').includes(code));
  let state: State = parseState(location.search);
  if (!byId.has(state.cuisine)) state.cuisine = '';

  form.hidden = false; mapBox.hidden = false;
  for (const a of root.querySelectorAll<HTMLElement>('[data-wm-pick]')) a.hidden = false;

  // ---- карта ----
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name: string, attrs: Record<string, string | number> = {}) => { const e = document.createElementNS(NS, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); return e; };
  interface Spot { code: string; x: number; y: number; small: boolean; path: SVGElement; mark: SVGElement }
  let land0 = [0, 0, 1000, 500];
  // Изгледът следва съотношението на рамката (на телефон тя е по-висока); светът стои по средата.
  const fitFrame = (): Box => { const [x, y, w, h] = land0, high = frame.clientWidth ? (w * frame.clientHeight) / frame.clientWidth : h; return { x, y: y + h / 2 - high / 2, w, h: high }; };
  let svg: SVGSVGElement | null = null, full: Box = { x: 0, y: 0, w: 1000, h: 500 }, view: Box = full, spots: Spot[] = [], focusCode = '';
  const perPx = () => (svg && svg.clientWidth ? view.w / svg.clientWidth : 1);

  function setView(next: Box) {
    view = next;
    if (!svg) return;
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
    svg.classList.toggle('wm-zoomed', view.w < full.w - 0.5);
    svg.querySelector('pattern')!.setAttribute('patternTransform', `rotate(45) scale(${perPx()})`); // щриховката е еднаква при всяко увеличение
    drawMarks();
  }
  function drawMarks() {
    const u = perPx(), list = state.cuisine ? byId.get(state.cuisine)!.dataset.wmCountries!.split(' ') : [];
    for (const s of spots) {
      const on = list.includes(s.code), r = (on ? 7 : s.small ? 4.5 : 3) * u;
      if (on) { s.mark.setAttribute('d', `M${s.x - r} ${s.y - r}h${2 * r}v${2 * r}h${-2 * r}Z`); }
      else s.mark.setAttribute('d', `M${s.x - r} ${s.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
    }
  }
  function paint() {
    const on = state.cuisine ? byId.get(state.cuisine)!.dataset.wmCountries!.split(' ') : [];
    for (const s of spots) {
      const selected = on.includes(s.code), shown = cuisinesOf(s.code).some((li) => !li.hidden);
      for (const e of [s.path, s.mark]) { e.classList.toggle('wm-selected', selected); e.classList.toggle('wm-dim', !shown); }
      s.path.setAttribute('aria-pressed', String(selected));
    }
    drawMarks();
  }

  async function load() {
    wait.hidden = false; fail.hidden = true;
    try {
      const res = await fetch(root.dataset.wmGeo!);
      if (!res.ok) throw new Error(String(res.status));
      const geo = (await res.json()) as { box: number[]; countries: { c?: string; d: string; x?: number; y?: number; small?: number }[] };
      build(geo);
      wait.hidden = true;
    } catch { wait.hidden = true; fail.hidden = false; }
  }
  function build(geo: { box: number[]; countries: { c?: string; d: string; x?: number; y?: number; small?: number }[] }) {
    land0 = geo.box; full = fitFrame();
    const s = el('svg', { viewBox: `${full.x} ${full.y} ${full.w} ${full.h}`, class: 'wm-svg', role: 'group', 'aria-label': document.getElementById('wm-map-h')!.textContent!, 'aria-describedby': 'wm-help' }) as SVGSVGElement;
    const defs = el('defs'), pat = el('pattern', { id: 'wm-hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse' });
    pat.append(el('rect', { width: 5, height: 5, class: 'wm-hatch-bg' }), el('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'wm-hatch-line' }));
    defs.append(pat); s.append(defs);
    const land = el('g'), active = el('g'), marks = el('g', { 'aria-hidden': 'true' });
    spots = [];
    for (const c of geo.countries) {
      const mine = c.c ? cuisinesOf(c.c) : [];
      if (!mine.length) { land.append(el('path', { d: c.d, class: 'wm-land' })); continue; }
      const path = el('path', { d: c.d, class: 'wm-has', role: 'button', tabindex: -1, 'data-wm-code': c.c!, 'aria-label': `${names[c.c!]} – ${mine.map((li) => li.querySelector('[data-wm-name]')!.textContent).join(', ')}` });
      const mark = el('path', { class: 'wm-mark' });
      active.append(path); marks.append(mark);
      spots.push({ code: c.c!, x: c.x!, y: c.y!, small: !!c.small, path, mark });
    }
    s.append(land, active, marks);
    spots.sort((a, b) => names[a.code].localeCompare(names[b.code], document.documentElement.lang));
    frame.querySelector('svg')?.remove();
    frame.append(s); svg = s;
    wire(s);
    roving(spots[0]?.code ?? '');
    setView(full); paint();
    if (state.cuisine) focusSelected();
  }
  function roving(code: string) {
    focusCode = code;
    for (const s of spots) s.path.setAttribute('tabindex', s.code === code ? '0' : '-1');
  }
  function focusSelected() {
    const codes = byId.get(state.cuisine)?.dataset.wmCountries?.split(' ') ?? [], hit = spots.filter((s) => codes.includes(s.code));
    if (!hit.length) return;
    roving(hit[0].code);
    const x = hit.reduce((n, s) => n + s.x, 0) / hit.length, y = hit.reduce((n, s) => n + s.y, 0) / hit.length;
    const w = Math.min(view.w, full.w / (hit[0].small ? 5 : 2.5));
    setView(centerOn(clampBox({ x: view.x, y: view.y, w, h: (w * full.h) / full.w }, full), x, y, full));
  }
  const reveal = (s: Spot) => { if (s.x < view.x || s.x > view.x + view.w || s.y < view.y || s.y > view.y + view.h) setView(centerOn(view, s.x, s.y, full)); };

  function chooseCountry(code: string, focusPanel: boolean) {
    const list = cuisinesOf(code).filter((li) => !li.hidden);
    if (!list.length) return;
    roving(code);
    select(list[0].dataset.wmItem!, { push: true, others: list.length > 1 ? list : undefined, move: false });
    if (focusPanel) picked.focus();
  }

  function wire(s: SVGSVGElement) {
    let drag: { x: number; y: number; box: Box; moved: boolean } | null = null, skip = false;
    s.addEventListener('pointerdown', (e) => { if (e.button === 0) drag = { x: e.clientX, y: e.clientY, box: view, moved: false }; skip = false; });
    s.addEventListener('pointermove', (e) => {
      if (!drag || view.w >= full.w - 0.5) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 8) return;
      drag.moved = true; s.setPointerCapture(e.pointerId);
      const u = drag.box.w / s.clientWidth;
      setView(clampBox({ ...drag.box, x: drag.box.x - dx * u, y: drag.box.y - dy * u }, full));
    });
    const stop = () => { skip = !!drag?.moved; drag = null; };
    s.addEventListener('pointerup', stop); s.addEventListener('pointercancel', stop);
    s.addEventListener('click', (e) => {
      if (skip) { skip = false; return; }
      const r = s.getBoundingClientRect(), u = perPx();
      const x = view.x + (e.clientX - r.left) * u, y = view.y + (e.clientY - r.top) * u;
      // първо маркер точно под пръста, после самата държава, накрая най-близкият маркер в обсег 22 px (цел 44 px)
      const code = nearest(spots, x, y, 8 * u)?.code ?? (e.target as Element).getAttribute('data-wm-code') ?? nearest(spots, x, y, 22 * u)?.code;
      if (code) chooseCountry(code, false);
    });
    s.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const i = spots.findIndex((p) => p.code === focusCode);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step || e.key === 'Home' || e.key === 'End') {
        const next = spots[e.key === 'Home' ? 0 : e.key === 'End' ? spots.length - 1 : (i + step! + spots.length) % spots.length];
        roving(next.code); reveal(next); (next.path as SVGElement).focus();
      } else if (e.key === 'Enter' || e.key === ' ') { if (spots[i]) chooseCountry(spots[i].code, false); }
      else if (e.key === '+' || e.key === '=') zoom(1.6); else if (e.key === '-') zoom(1 / 1.6); else if (e.key === '0') setView(full);
      else return;
      e.preventDefault();
    });
  }
  const zoom = (f: number) => {
    const s = spots.find((p) => p.code === focusCode), on = state.cuisine ? byId.get(state.cuisine)!.dataset.wmCountries!.split(' ') : [];
    const target = spots.find((p) => on.includes(p.code)) ?? (document.activeElement === s?.path ? s : undefined);
    setView(f > 1 && target && view.w >= full.w - 0.5 ? centerOn(zoomBy(view, f, full), target.x, target.y, full) : zoomBy(view, f, full));
  };

  // ---- списък, филтри, избор, адрес ----
  function filter() {
    let n = 0;
    for (const li of items) {
      li.hidden = !matches({ text: li.dataset.wmText!, parts: li.dataset.wmParts!, kind: li.dataset.wmKind! }, state);
      if (!li.hidden) n++;
    }
    const filtered = !!(state.q || state.part || state.kind);
    status.textContent = !filtered ? '' : n === 0 ? root.dataset.wmNone! : (n === 1 ? root.dataset.wmFoundOne! : root.dataset.wmFoundOther!).replace('{n}', String(n));
    paint();
  }
  function panel(others?: HTMLElement[]) {
    const li = state.cuisine ? byId.get(state.cuisine)! : null;
    for (const x of items) { if (x === li) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }
    picked.hidden = !li;
    body.replaceChildren();
    if (!li) return;
    const copy = (s: string) => li.querySelector(s)!.cloneNode(true) as HTMLElement;
    const name = copy('[data-wm-name]'); name.removeAttribute('data-wm-name');
    const links = document.createElement('p'); links.className = 'wm-links'; links.append(copy('[data-wm-all]'));
    body.append(name, copy('[data-wm-where]'), copy('[data-wm-count]'), links, copy('details'));
    if (others) {
      const p = document.createElement('p'); p.append(root.dataset.wmChoose!, ' ');
      for (const o of others) { const a = document.createElement('a'); a.className = 'more-link'; a.href = `?cuisine=${o.dataset.wmItem}`; a.dataset.wmPick = ''; a.textContent = o.querySelector('[data-wm-name]')!.textContent; p.append(a, ' '); }
      body.append(p);
    }
  }
  const url = () => `${location.pathname}${toQuery(state)}`;
  function select(id: string, { push, others, move = true }: { push: boolean; others?: HTMLElement[]; move?: boolean }) {
    if (id === state.cuisine && !others) { panel(); return; }
    state = { ...state, cuisine: id };
    if (push) history.pushState(null, '', url());
    panel(others); paint();
    status.textContent = id ? `${picked.querySelector('h2')!.textContent}: ${byId.get(id)!.querySelector('[data-wm-name]')!.textContent}. ${body.querySelector('[data-wm-where]')!.textContent!.trim()}. ${body.querySelector('[data-wm-count]')!.textContent}` : '';
    if (id && move) focusSelected();
  }
  function fromForm() {
    const f = new FormData(form), next = parseState(`?${new URLSearchParams(f as unknown as Record<string, string>)}`);
    state = { ...next, cuisine: state.cuisine };
    history.replaceState(null, '', url());
    filter();
  }
  function restore() {
    state = parseState(location.search);
    if (!byId.has(state.cuisine)) state.cuisine = '';
    for (const k of ['q', 'part', 'kind'] as const) (form.elements.namedItem(k) as HTMLInputElement).value = state[k];
    filter(); panel(); paint();
    if (state.cuisine) focusSelected(); else setView(full);
  }

  form.addEventListener('input', fromForm);
  form.addEventListener('submit', (e) => e.preventDefault());
  $('[data-wm-reset]').addEventListener('click', () => { form.reset(); fromForm(); });
  $('[data-wm-clear]').addEventListener('click', () => { select('', { push: true }); setView(full); (svg?.querySelector<SVGElement>('[tabindex="0"]') ?? form.querySelector('input'))?.focus(); });
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-wm-pick]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    select(new URL(a.href).searchParams.get('cuisine')!, { push: true });
    picked.focus(); picked.scrollIntoView({ block: 'nearest' });
  });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-wm-zoom]')) b.addEventListener('click', () => (b.dataset.wmZoom === 'reset' ? setView(full) : zoom(b.dataset.wmZoom === 'in' ? 1.6 : 1 / 1.6)));
  $('[data-wm-retry]').addEventListener('click', load);
  addEventListener('popstate', restore);
  addEventListener('resize', () => {
    if (!svg) return;
    const next = fitFrame();
    if (Math.abs(next.h - full.h) > 1) { full = next; setView(clampBox(view, full)); } else drawMarks();
  });

  restore();
  // Геометрията се тегли едва когато картата е близо до екрана.
  new IntersectionObserver((entries, o) => { if (entries.some((x) => x.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '200px' }).observe(mapBox);
}
