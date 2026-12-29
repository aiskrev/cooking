// Страницата „График за готвене“. Правилата са в src/lib/plan/*; тук са изгледът, таймерите и записът („cooking-plan“).
import { formatMinutes, localeInfo } from '../i18n';
import { locale } from '../i18n/client';
import { tPlan } from '../i18n/features/plan';
import { dateText, today } from '../lib/menu/dates';
import { cookings } from '../lib/menu/model';
import { problems, type Wait } from '../lib/plan/schedule';
import { MAX_DISHES, edit, emptyState, finish, late, moveTask, readState, readyAt, replan, running, schedule, start, undone, type Scheduled, type State } from '../lib/plan/state';
import { KINDS, NEEDS, shortBy, tasksOf, type Kind, type PlanRecipe, type Task } from '../lib/plan/tasks';
import { parse } from '../lib/search/parse';
import { idOf } from '../lib/shopping/merge';
import { replaceSource } from '../lib/shopping/store-api';
import { api, getMe, localFavorites } from './account';
import { keepDel, keepGet, keepSet, onKeepChange } from './keep';
import { loadMenu } from './menu-store';
import { loadSearch } from './search-data';
import { loadEntries } from './shopping-local';

const x = (k: Parameters<typeof tPlan>[1], p?: Record<string, string | number>) => tPlan(locale, k, p);
const intl = localeInfo[locale].intl;
const root = document.querySelector<HTMLElement>('[data-pl]')!;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
type Props = Record<string, unknown>;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string | false | null | undefined)[]) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) { if (k.includes('-')) n.setAttribute(k, v === true ? '' : String(v)); else (n as any)[k] = v; }
  n.append(...kids.filter((k): k is Node | string => !!k));
  return n;
};
const button = (focus: string, text: string, on: () => void, cls = 'btn small secondary', label?: string) => { const b = el('button', { type: 'button', className: cls, textContent: text, 'data-pl-f': focus, 'aria-label': label }); b.addEventListener('click', on); return b; };
const nowMin = () => Math.floor(Date.now() / 60000);

const load = () => readState(keepGet('cooking-plan') ?? (hasRaw() ? null : undefined));
function hasRaw() { try { return localStorage.getItem('cooking-plan') !== null; } catch { return false; } }
let { state, damaged } = load();
const recipes = new Map<string, PlanRecipe>();
let waits: Wait[] = [], outcome: Scheduled | null = null, saved = true;
const say = (t: string) => { $('[data-pl-status]').textContent = saved ? t : `${t} ${x('save.fail')}`; };
function commit(next: State, message?: string, focus?: string): void {
  state = next; saved = keepSet('cooking-plan', undefined, state);
  render(focus); if (message) say(message);
}

async function recipe(id: string): Promise<PlanRecipe> {
  let r = recipes.get(id);
  if (!r) {
    const res = await fetch(`/plan/${encodeURIComponent(id)}.json`);
    r = res.ok ? ((await res.json()) as PlanRecipe) : undefined;
    if (!r || r.id !== id || !r.steps) throw new Error(`plan/${id}: ${res.status}`);
    recipes.set(id, r);
  }
  return r;
}
const titleOf = (dish: string) => { const r = recipes.get(state.dishes.find((d) => d.id === dish)?.recipe ?? dish); return r?.titles[locale] ?? r?.titles.bg ?? '…'; };
function textOf(t: Task): string {
  if (t.step < 0) return t.kind === 'preheat' ? (t.temp ? x('preheat.at', { t: t.temp }) : x('preheat')) : x('rest.added');
  const r = recipes.get(state.dishes.find((d) => d.id === t.dish)?.recipe ?? t.dish), s = (r?.steps[locale] ?? r?.steps.bg)?.[t.step];
  if (!s) return `${x(`k.${t.kind}`)} (${t.step + 1})`;
  return s.title ? `${s.title}. ${s.text}` : s.text;
}
/** Първото изречение: достатъчно, за да се познае стъпката; цялата е под „Цялата стъпка“ */
function brief(text: string, max = 90): string {
  const first = /^.{12,}?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  return first.length > max ? `${first.slice(0, max - 1).trimEnd()}…` : first;
}
const whole = (t: Task) => { const all = textOf(t), head = brief(all); return [el('p', { className: 'pl-text', textContent: head }), all !== head && el('details', { className: 'pl-full', 'data-pl-full': t.id }, el('summary', { textContent: x('full') }), el('p', { textContent: all }))] as const; };
/** Кратко име на задача за съобщения: ястието и началото на стъпката */
const short = (id: string) => { const t = state.tasks.find((y) => y.id === id); return t ? `${titleOf(t.dish)}: ${brief(textOf(t), 50)}` : id; };

const local = (m: number) => new Date(m * 60000);
const clock = (m: number) => new Intl.DateTimeFormat(intl, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(local(m));
const dayOf = (m: number) => today(local(m));
const when = (m: number) => (dayOf(m) === dayOf(state.serve) ? clock(m) : `${dateText(dayOf(m), intl, { day: 'numeric', month: 'long' })}, ${clock(m)}`);
function dayTitle(d: string): string {
  const diff = Math.round((Date.parse(dayOf(state.serve)) - Date.parse(d)) / 86_400_000);
  return `${dateText(d, intl)}${diff === 1 ? ` (${x('prevday')})` : diff > 1 ? ` (${x('daysbefore', { n: diff })})` : ''}`;
}
const inputValue = (m: number) => `${dayOf(m)}T${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(local(m))}`;
const defaultServe = () => { const d = new Date(); d.setHours(19, 0, 0, 0); if (d.getTime() < Date.now() + 3600_000) d.setDate(d.getDate() + 1); return Math.floor(d.getTime() / 60000); };

// ---------- подреждане ----------
const planned = () => Object.keys(state.starts).length > 0;
function arrange(base: State, fresh: boolean, message?: string, focus?: string): void {
  if (!base.dishes.length) return commit({ ...base, starts: {}, started: {}, done: {} }, message ?? x('need.dishes'), focus);
  if (!base.serve) base = { ...base, serve: defaultServe() };
  outcome = fresh ? schedule(base, nowMin()) : replan(base, nowMin());
  // при провал след започване часовете и напредъкът остават; иначе няма график
  if (!outcome.ok) { waits = []; return commit(running(base) ? base : { ...base, starts: {} }, message, focus); }
  waits = outcome.waits;
  commit(outcome.state, message ?? x('say.plan'), focus);
}
/** След промяна: готовият график се подрежда наново (приключеното остава) */
const changed = (next: State, message: string, focus?: string) => (planned() ? arrange(next, false, message, focus) : commit(next, message, focus));

// ---------- ястия ----------
async function addDish(id: string, o: { portions?: number; date?: string; meal?: string } = {}): Promise<boolean> {
  if (state.dishes.some((d) => d.recipe === id)) { say(x('exists', { title: titleOf(id) })); return false; }
  if (state.dishes.length >= MAX_DISHES) { say(x('max')); return false; }
  let r: PlanRecipe;
  try { r = await recipe(id); } catch { say(x('fail')); return false; }
  if (state.dishes.some((d) => d.recipe === id)) return false;
  changed({ ...state, serve: state.serve || defaultServe(), dishes: [...state.dishes, { id, recipe: id, portions: o.portions ?? r.servings, ...(o.date ? { date: o.date, meal: o.meal } : {}) }], tasks: [...state.tasks, ...tasksOf(r)] }, x('added', { title: titleOf(id) }));
  return true;
}
function removeDish(id: string): void {
  const title = titleOf(id), drop = new Set(state.tasks.filter((t) => t.dish === id).map((t) => t.id));
  const keep = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k)));
  changed({ ...state, dishes: state.dishes.filter((d) => d.id !== id), tasks: state.tasks.filter((t) => t.dish !== id).map((t) => ({ ...t, after: t.after.filter((a) => !drop.has(a)) })), starts: keep(state.starts), started: keep(state.started), done: keep(state.done) }, x('removed', { title }));
}

// ---------- изглед ----------
function paintDishes(): void {
  $('[data-pl-nodishes]').hidden = !!state.dishes.length;
  $('[data-pl-dishes]').replaceChildren(...state.dishes.map((d) => {
    const r = recipes.get(d.recipe), title = titleOf(d.id), n = el('input', { type: 'number', min: '1', max: '99', inputMode: 'numeric', value: String(d.portions), 'data-pl-f': `portions:${d.id}`, 'aria-label': x('portions', { title }) });
    n.addEventListener('change', () => { const v = Math.round(Number(n.value)); if (v >= 1 && v <= 99) commit({ ...state, dishes: state.dishes.map((y) => (y.id === d.id ? { ...y, portions: v } : y)) }, undefined, `portions:${d.id}`); else n.value = String(d.portions); });
    return el('li', { 'data-pl-dish': d.id }, el('a', { href: r?.urls[locale] ?? r?.urls.bg ?? '#', textContent: title }), el('label', {}, x('portions.label'), n), button(`rm:${d.id}`, x('remove'), () => removeDish(d.id), 'link-btn', x('remove.of', { title })));
  }));
}
function paintKitchen(): void {
  const f = $<HTMLFormElement>('[data-pl-kitchen]');
  const set = (n: string, v: string) => { const i = f.elements.namedItem(n) as HTMLInputElement; if (document.activeElement !== i) i.value = v; };
  set('serve', inputValue(state.serve || defaultServe()));
  for (const k of ['cooks', 'ovens', 'burners', 'vessels'] as const) set(k, String(state.res[k]));
}
function taskNode(t: Task, n: number): HTMLElement {
  const id = t.id, label = x('task.of', { n, title: titleOf(t.dish) });
  const change = (e: Parameters<typeof edit>[2], f: string) => changed(edit(state, id, e, nowMin()), x('say.edit'), f);
  const kind = el('select', { 'data-pl-f': `kind:${id}`, 'data-pl-kind': true }, ...KINDS.map((k) => el('option', { value: k, textContent: x(`k.${k}`) })));
  kind.value = t.kind; kind.addEventListener('change', () => change({ kind: kind.value as Kind }, `kind:${id}`));
  const minutes = el('input', { type: 'number', min: '1', max: '4320', inputMode: 'numeric', value: String(t.minutes), 'data-pl-f': `min:${id}`, 'data-pl-min': true });
  minutes.addEventListener('change', () => { const v = Math.round(Number(minutes.value)); if (v >= 1 && v <= 4320) change({ minutes: v }, `min:${id}`); else minutes.value = String(t.minutes); });
  const temp = NEEDS[t.kind].oven ? el('input', { type: 'number', min: '50', max: '300', inputMode: 'numeric', value: t.temp ? String(t.temp) : '', 'data-pl-f': `temp:${id}`, 'data-pl-temp': true }) : null;
  temp?.addEventListener('change', () => change({ temp: temp.value ? Math.round(Number(temp.value)) : null }, `temp:${id}`));
  const after = el('select', { 'data-pl-f': `after:${id}`, 'data-pl-after': true }, el('option', { value: '', textContent: x('after.none') }), ...state.tasks.filter((y) => y.id !== id).map((y) => el('option', { value: y.id, textContent: short(y.id) })));
  after.value = t.after[0] ?? ''; after.addEventListener('change', () => change({ after: after.value || null }, `after:${id}`));
  return el('li', { className: 'pl-task', 'data-pl-task': id },
    ...whole(t),
    el('p', { className: `pl-src${t.src === 'guess' ? ' is-guess' : ''}`, textContent: `${x(`src.${t.src}`)}${t.step < 0 ? ` · ${x('task.added')}` : ''}` }),
    el('div', { className: 'pl-task-fields', role: 'group', 'aria-label': label }, el('label', {}, x('kind'), kind), el('label', {}, x('minutes'), minutes), temp && el('label', {}, x('temp'), temp), el('label', { className: 'pl-wide' }, x('after'), after)));
}
function paintTasks(): void {
  $('[data-pl-taskbox]').hidden = !state.dishes.length;
  const box = $('[data-pl-tasks]'), open = new Set([...box.querySelectorAll<HTMLDetailsElement>('details[open]')].map((d) => d.dataset.plGroup));
  box.replaceChildren(...state.dishes.map((d) => {
    const tasks = state.tasks.filter((t) => t.dish === d.id), r = recipes.get(d.recipe), gap = r ? shortBy(r, tasks) : null;
    return el('details', { 'data-pl-group': d.id, open: open.has(d.id) }, el('summary', { textContent: titleOf(d.id) }),
      gap && el('p', { className: 'notice', textContent: x('short', { a: formatMinutes(locale, gap.tasks), b: formatMinutes(locale, gap.recipe) }) }),
      el('ul', {}, ...tasks.map((t, i) => taskNode(t, i + 1))));
  }));
}
function paintNotes(): void {
  const out: HTMLElement[] = [], note = (lines: string[], cls = 'notice', title = '') => out.push(el('div', { className: cls }, title && el('p', { textContent: title }), ...lines.map((l) => el('p', { textContent: l }))));
  const o = outcome;
  if (o && !o.ok) {
    if ('cycle' in o) note([x('cycle', { list: o.cycle.map((id) => `„${short(id)}“`).join(' → ') })], 'notice pl-problems');
    else note([x('missing', { res: x(`res.${o.missing}`) })], 'notice pl-problems');
  }
  if (planned()) {
    const ready = readyAt(state);
    if (ready > state.serve) {
      const why = o && o.ok ? o.late?.reason : undefined;
      note([x('impossible', { want: when(state.serve), t: when(ready) }), why?.kind === 'chain' ? x('why.chain', { title: titleOf(state.tasks.find((t) => t.id === why.ids[0])!.dish), m: formatMinutes(locale, why.minutes) }) : why ? x('why.resource', { task: short(why.task), res: x(`res.${why.res}`), by: short(why.by) }) : ''].filter(Boolean), 'notice pl-problems');
    } else note([x('ready', { t: when(ready) })]);
    const done = new Map(Object.entries(state.done)), list = problems(state.tasks.filter((t) => t.id in state.starts), state.starts, state.res, done).map((p) => x(`p.${p.kind}`, { a: short(p.a), b: short(p.b) }));
    for (const t of state.tasks) if (!(t.id in state.done) && !(t.id in state.started) && state.starts[t.id] < nowMin()) list.push(x('p.past', { a: short(t.id) }));
    if (list.length) note(list, 'notice pl-problems', x('problems'));
    const moved = waits.filter((w) => w.by !== w.id).map((w) => x('moved', { task: short(w.id), res: x(`res.${w.res}`), by: short(w.by) }));
    if (moved.length) note(moved, 'notice', x('moved.title'));
  }
  $('[data-pl-notes]').replaceChildren(...out);
}
function status(t: Task): string {
  if (t.id in state.done) return x('status.done', { t: clock(state.done[t.id]) });
  if (!(t.id in state.started)) return '';
  const left = Math.ceil(((state.started[t.id] + t.minutes) * 60000 - Date.now()) / 1000);
  if (left <= 0) return x('status.over');
  const h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60, s = left % 60;
  return x('status.run', { t: `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s).padStart(2, '0')}` });
}
function rowNode(t: Task): HTMLElement {
  const id = t.id, s = state.starts[id], done = id in state.done, run = id in state.started && !done, name = short(id);
  const r = recipes.get(state.dishes.find((d) => d.id === t.dish)?.recipe ?? t.dish);
  const act = (key: string, what: string, fn: () => void, cls = 'btn small secondary') => button(`${key}:${id}`, what, fn, cls, x('btn.of', { what, task: name }));
  return el('li', { className: `pl-row${done ? ' is-done' : run ? ' is-run' : ''}`, 'data-pl-row': id },
    el('div', { className: 'pl-time', textContent: `${clock(s)}–${clock(s + t.minutes)}` }),
    el('div', {},
      el('p', { className: 'pl-dish-name' }, el('a', { href: r?.urls[locale] ?? r?.urls.bg ?? '#', textContent: titleOf(t.dish) })),
      ...whole(t),
      el('p', { className: `pl-src${t.src === 'guess' ? ' is-guess' : ''}`, textContent: [x(`k.${t.kind}`), NEEDS[t.kind].oven ? (t.temp ? x('oven.at', { t: t.temp }) : x('oven.unknown')) : '', formatMinutes(locale, t.minutes), x(`src.${t.src}`)].filter(Boolean).join(' · ') }),
      el('p', { 'data-pl-state': id, textContent: status(t) }),
      el('div', { className: 'pl-acts' },
        !done && !run && act('start', x('start'), () => commit(start(state, id, nowMin()), x('say.start', { task: name }), `done:${id}`)),
        !done && act('done', x('done'), () => commit(finish(state, id, nowMin()), x('say.done', { task: name }), `undo:${id}`), 'btn small'),
        done && act('undo', x('undo.done'), () => commit(undone(state, id, nowMin()), x('say.undone', { task: name }), `done:${id}`)),
        !done && !run && act('earlier', x('earlier'), () => commit(moveTask(state, id, -5, nowMin()), x('say.move', { task: name }), `earlier:${id}`), 'link-btn'),
        !done && !run && act('later', x('later'), () => commit(moveTask(state, id, 5, nowMin()), x('say.move', { task: name }), `later:${id}`), 'link-btn'))));
}
function paintPlan(): void {
  const has = planned();
  $('[data-pl-planbox]').hidden = !has && !(outcome && !outcome.ok);
  $('[data-pl-late]').hidden = $('[data-pl-remake]').hidden = !has;
  paintNotes();
  const days = new Map<string, Task[]>();
  if (has) for (const t of state.tasks.filter((t) => t.id in state.starts).sort((a, b) => state.starts[a.id] - state.starts[b.id] || (a.id < b.id ? -1 : 1))) { const d = dayOf(state.starts[t.id]); days.set(d, [...(days.get(d) ?? []), t]); }
  $('[data-pl-timeline]').replaceChildren(...[...days].flatMap(([d, tasks]) => [el('h3', { textContent: dayTitle(d) }), el('ol', {}, ...tasks.map(rowNode))]));
  $('[data-pl-log]').replaceChildren(...[...state.log].reverse().map((e) => el('li', { textContent: `${when(e.at)} – ${x(`log.${e.e}`, { task: e.task ? short(e.task) : '', n: e.n ?? 0 })}` })));
}
function render(focus?: string): void {
  const active = focus ?? (document.activeElement as HTMLElement | null)?.dataset?.plF;
  paintDishes(); paintKitchen(); paintTasks(); paintPlan();
  $('[data-pl-shopbox]').hidden = !state.dishes.length;
  if (active) { const n = root.querySelector<HTMLElement>(`[data-pl-f="${CSS.escape(active)}"]`); n?.closest('details')?.setAttribute('open', ''); n?.focus({ preventScroll: true }); }
}

// ---------- таймери ----------
const rung = new Set<string>();
function tick(first = false): void {
  for (const t of state.tasks) {
    if (!(t.id in state.started) || t.id in state.done) continue;
    const n = root.querySelector<HTMLElement>(`[data-pl-state="${CSS.escape(t.id)}"]`), text = status(t);
    if (n) n.textContent = text;
    const key = `${t.id}@${state.started[t.id]}+${t.minutes}`;
    if (Date.now() >= (state.started[t.id] + t.minutes) * 60000 && !rung.has(key)) {
      rung.add(key); $('[data-pl-alert]').textContent = x('over.say', { task: short(t.id) });
      if (!first) navigator.vibrate?.([200, 100, 200]);
    }
  }
}
window.setInterval(() => tick(), 1000);

// ---------- търсене на рецепта и меню ----------
const q = $<HTMLInputElement>('[data-pl-q]'), favBtn = $('[data-pl-fav]');
let asked = 0, typing: number | undefined;
async function find(): Promise<void> {
  const my = ++asked, list = $('[data-pl-results]'), msg = $('[data-pl-found]'), text = q.value.trim(), fav = favBtn.getAttribute('aria-pressed') === 'true';
  if (!text && !fav) { list.replaceChildren(); msg.textContent = ''; return; }
  msg.textContent = x('loading');
  try {
    const data = await loadSearch((b) => b), p = parse(text, { locale, cuisines: data.index.cuisines, vocab: data.vocab, mode: 'smart' });
    let mine: Set<string> | null = null;
    if (fav) {
      mine = new Set(localFavorites());
      if ((await getMe()).user) { try { mine = new Set((await api<{ favorites: { slug: string }[] }>('/api/account/favorites')).favorites.map((f) => f.slug)); } catch { /* тези от браузъра */ } }
    }
    const words = (p.plain ? text : p.text ?? '').toLocaleLowerCase(intl).split(/\s+/).filter(Boolean);
    const hits = (text && !p.plain ? data.matcher.search(p).map((h) => h.r) : data.kitchen.recipes).filter((r) => (!mine || mine.has(r.i)) && words.every((w) => r.n.toLocaleLowerCase(intl).includes(w)));
    if (my !== asked) return;
    msg.textContent = hits.length ? '' : x('search.none');
    list.replaceChildren(...hits.slice(0, 8).map((r) => el('li', {}, button(`pick:${r.i}`, r.n, () => { void addDish(r.i).then((added) => { if (!added) return; q.value = ''; favBtn.setAttribute('aria-pressed', 'false'); void find(); q.focus(); }); }, 'pl-pick'))));
  } catch { if (my === asked) msg.textContent = x('fail'); }
}
q.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(() => void find(), 200); });
favBtn.addEventListener('click', () => { favBtn.setAttribute('aria-pressed', String(favBtn.getAttribute('aria-pressed') !== 'true')); void find(); });

const daySelect = $<HTMLSelectElement>('[data-pl-day]');
function paintDays(): void {
  const { menu } = loadMenu(), days = [...new Set(Object.keys(menu.slots).map((k) => k.slice(0, 10)))].filter((d) => d >= today()).sort().filter((d) => cookings(menu, [d]).length);
  daySelect.replaceChildren(el('option', { value: '', textContent: x('fromday.pick') }), ...days.map((d) => el('option', { value: d, textContent: dateText(d, intl) })));
  $('[data-pl-fromday]').hidden = !days.length; $('[data-pl-noday]').hidden = !!days.length;
}
async function addDay(date: string): Promise<void> {
  const list = cookings(loadMenu().menu, [date]);
  // празен график: сервирането е в деня от менюто
  if (!state.dishes.length && list.length) { const at = new Date(`${date}T19:00`); state = { ...state, serve: Math.floor(at.getTime() / 60000) }; }
  for (const c of list) await addDish(c.r, { portions: c.portions, date, meal: c.meal });
}
$('[data-pl-addday]').addEventListener('click', () => { if (daySelect.value) void addDay(daySelect.value); });

// ---------- управление ----------
const kitchen = $<HTMLFormElement>('[data-pl-kitchen]');
kitchen.addEventListener('submit', (e) => e.preventDefault());
kitchen.addEventListener('change', () => {
  const v = (n: string) => (kitchen.elements.namedItem(n) as HTMLInputElement).value;
  const int = (n: 'cooks' | 'ovens' | 'burners' | 'vessels', min: number, max: number) => { const y = Math.round(Number(v(n))); return v(n) !== '' && y >= min && y <= max ? y : state.res[n]; };
  const at = new Date(v('serve')).getTime(), serve = Number.isFinite(at) ? Math.floor(at / 60000) : state.serve;
  changed({ ...state, serve, res: { cooks: int('cooks', 1, 6), ovens: int('ovens', 0, 4), burners: int('burners', 0, 8), vessels: int('vessels', 1, 20) } }, x('say.edit'));
});
$('[data-pl-make]').addEventListener('click', () => arrange(state, !running(state)));
$('[data-pl-remake]').addEventListener('click', () => arrange(state, !running(state)));
$('[data-pl-late]').addEventListener('click', () => { const next = late(state, nowMin()); waits = []; outcome = null; commit(next); say(x('late.done', { t: when(readyAt(next)) })); });

$('[data-pl-shop]').addEventListener('click', async () => {
  const out = $('[data-pl-shopout]'), listed = loadEntries(), byDate = new Map<string, State['dishes']>(), skip: string[] = [];
  for (const d of state.dishes) {
    const date = d.date ?? dayOf(state.serve || defaultServe());
    if (listed.some((e) => idOf(e).startsWith('menu:') && idOf(e).includes(`:${date}.`) && e.slug === d.recipe)) { skip.push(titleOf(d.id)); continue; }
    byDate.set(date, [...(byDate.get(date) ?? []), d]);
  }
  let ok = true;
  for (const [date, dishes] of byDate) ok = (await replaceSource('plan', date, dishes.map((d) => ({ recipeId: d.recipe, servings: d.portions, sourceKey: `${date}:${d.recipe}`, label: { bg: `График за ${dateText(date, 'bg-BG', { day: 'numeric', month: 'long' })}`, en: `Plan for ${dateText(date, 'en-GB', { day: 'numeric', month: 'long' })}` } })))).ok && ok;
  out.textContent = [!ok ? x('shop.fail') : byDate.size ? x('shop.done') : '', skip.length ? x('shop.skip', { list: skip.join(', ') }) : ''].filter(Boolean).join(' ');
});
let armed = 0;
$('[data-pl-clear]').addEventListener('click', (e) => {
  const b = e.currentTarget as HTMLButtonElement;
  if (!armed) { b.textContent = x('clear.ask'); armed = window.setTimeout(() => { armed = 0; b.textContent = x('clear'); }, 5000); return; }
  clearTimeout(armed); armed = 0; b.textContent = x('clear');
  keepDel('cooking-plan'); state = emptyState(); outcome = null; waits = []; render(); say(x('cleared'));
});

/** Записаният график: данните на рецептите се зареждат наново; часовете и ходът са от записа */
async function restore(): Promise<void> {
  const missing = (await Promise.all(state.dishes.map((d) => recipe(d.recipe).then(() => '', () => d.recipe)))).filter(Boolean);
  if (missing.length) { const w = $('[data-pl-warn]'); w.hidden = false; w.textContent = x('fail'); }
  render(); tick(true);
}
/** #dish=<рецепта> или #day=<ден от менюто> – от рецептата и от менюто */
async function fromHash(): Promise<void> {
  const h = new URLSearchParams(location.hash.slice(1)), dish = h.get('dish'), day = h.get('day');
  if (!dish && !day) return;
  window.history.replaceState(null, '', location.pathname);
  if (dish && /^[a-z0-9-]{1,160}$/.test(dish)) await addDish(dish);
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) await addDay(day);
}
onKeepChange('cooking-plan', () => { ({ state } = load()); outcome = null; waits = []; void restore(); });
onKeepChange('week-menu', paintDays);
if (damaged) { const w = $('[data-pl-warn]'); w.textContent = x('damaged'); w.hidden = false; }
paintDays(); render();
void restore().then(fromHash);
window.addEventListener('hashchange', () => void fromHash());

