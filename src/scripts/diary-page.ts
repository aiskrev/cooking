// F17: страницата „Моят кулинарен дневник“. Само textContent – нищо от посетителя не минава през innerHTML.
import { hrefc, intl, locale } from '../i18n/client';
import { tDiary } from '../i18n/features/diary';
import { cleanEntry, collectionsOf, dayOf, DiaryConflict, mergeEdit, replaced, sameEntry, filterEntries, isDay, makeEntry, makeFile, MAX, newId, parseFile, planImport, retag, collectionList, type Entry, type PhotoData } from '../lib/diary/model';
import { getMe, hasSessionHint, type Me } from './account';
import { DiaryError, fromBase64, preparePhoto, toBase64 } from './diary-photos';
import { accountStore, guestStore, onGuestChange, type DiaryStore } from './diary-store';
import { goneTitle } from './gone';
import { byId, loadKitchen, type KitchenRecipe } from './kitchen-data';
import { syncOn } from './sync-flag';

const root = document.querySelector<HTMLElement>('[data-diary]')!;
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
const tx = (k: Parameters<typeof tDiary>[1], p?: Record<string, string | number>) => tDiary(locale, k, p);
const list = $('[data-diary-list]'), status = $('[data-diary-status]'), filters = $<HTMLFormElement>('[data-diary-filters]');
const undoBtn = $<HTMLButtonElement>('[data-diary-undo]'), retryBtn = $<HTMLButtonElement>('[data-diary-retry]');
const fmt = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

let store: DiaryStore = guestStore, me: Me | null = null, entries: Entry[] = [], recipes = new Map<string, KitchenRecipe>();
let editing: string | null = null, draw = 0, moveLater = false, ready = false, undo: (() => Promise<void>) | null = null;
const urls = new Map<string, string>(); // data: адреси (CSP на сайта не допуска blob: за снимки)

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n;
};
// След натискане списъкът се прерисува и под показалеца може да застане друг бутон (Firefox го натиска при двоен клик):
// бутон, появил се след предишното натискане, не приема следващо веднага.
let clickedAt = -1e9;
const button = (text: string, cls: string, fn: (b: HTMLButtonElement) => unknown, label?: string) => {
  const b = el('button', { type: 'button', className: cls, textContent: text });
  if (label) b.setAttribute('aria-label', label);
  const born = performance.now();
  b.addEventListener('click', (ev) => {
    const now = performance.now();
    if (ev.detail > 1 || (born > clickedAt && now - clickedAt < 500)) return;
    clickedAt = now; void fn(b);
  });
  return b;
};
const title = (e: Entry) => recipes.get(e.recipe)?.n ?? e.titles[locale] ?? e.titles.bg ?? e.titles.en ?? e.recipe;
const why = (err: unknown) => (err instanceof DiaryError ? tx(`err.${err.code}`) : err instanceof Error && err.message !== 'diary: full' ? err.message : tx('err.storage'));
function say(text: string, onUndo: (() => Promise<void>) | null = null): void {
  status.textContent = text; undo = onUndo; undoBtn.hidden = !onUndo; retryBtn.hidden = true;
}
const warn = (text: string) => { const w = $('[data-diary-warn]'); w.hidden = !text; w.textContent = text; };
/** Действие с бутон: докато тече, второ натискане не прави нищо */
let busy = false;
async function act(fn: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  try { await fn(); } catch (err) { say(tx('err.save', { why: why(err) })); } finally { busy = false; }
}
async function save(e: Entry): Promise<void> {
  if (!(await store.save(e))) warn(tx('memory'));
}

/** Записва промяна на отворен запис. Ако междувременно е променен другаде, събира двете промени; връща записаното и дали е събирано */
type Kept = { entry: Entry; merged: boolean; lost: ReturnType<typeof replaced> };
async function commit(mine: Entry, base: Entry): Promise<Kept> {
  let merged = false;
  const lost = new Set<Kept['lost'][number]>();
  for (let i = 0; i < 4; i++) {
    try { if (!(await store.save(mine, base))) warn(tx('memory')); return { entry: mine, merged, lost: [...lost] }; } catch (err) {
      if (!(err instanceof DiaryConflict)) throw err;
      if (!err.current) throw err;
      const next = mergeEdit(base, err.current, mine);
      if (!next) throw err;
      merged ||= !sameEntry(err.current, base); replaced(base, err.current, mine).forEach((k) => lost.add(k)); mine = next; base = err.current;
    }
  }
  throw new Error(tx('err.storage'));
}
/** Какво да се каже след запис: при заменена оценка, порции или дата не се твърди, че всичко е събрано */
const told = (r: Kept, plain: 'saved' | 'photo.added') => (r.lost.length ? tx('clash.replaced', { fields: r.lost.map((k) => tx(k === 'family' ? 'family.badge' : k).toLocaleLowerCase(intl)).join(', ') }) : tx(r.merged ? 'clash.merged' : plain));

async function photoUrl(id: string): Promise<string | null> {
  const key = `${store.owner}:${id}`;
  let u = urls.get(key);
  if (u) return u;
  const blob = await store.photo(id).catch(() => null);
  if (!blob) return null;
  u = `data:${blob.type};base64,${await toBase64(blob)}`;
  urls.set(key, u);
  return u;
}
function photoList(e: Entry, edit: boolean): HTMLElement {
  const ul = el('ul', { className: 'diary-photos' });
  e.photos.forEach((id, i) => {
    const img = el('img', { alt: tx('photo.alt', { n: i + 1, title: title(e) }), width: 144, height: 144, decoding: 'async' });
    const li = el('li', {}, img);
    void photoUrl(id).then((u) => { if (u) img.src = u; else if (!edit) li.remove(); });
    if (edit) li.append(button(tx('photo.remove', { n: i + 1 }), 'link-btn', () => act(async () => { replace(await store.deletePhoto(e, id)); say(tx('photo.removed')); render(); focusIn(e.id, 'input[type=file]'); })));
    ul.append(li);
  });
  return ul;
}
const replace = (e: Entry) => { entries = entries.some((x) => x.id === e.id) ? entries.map((x) => (x.id === e.id ? e : x)) : [...entries, e]; };
const focusIn = (id: string, sel: string) => list.querySelector<HTMLElement>(`[data-diary-entry="${id}"] ${sel}`)?.focus();

function view(e: Entry): HTMLElement[] {
  const r = recipes.get(e.recipe);
  // индексът е зареден, а рецептата я няма в него: спряна е от публикуване – остава името, без връзка към липсваща страница
  const head = el('h3', {}, !r && recipes.size ? goneTitle(title(e)) : el('a', { href: r?.u ?? hrefc('recipes', e.recipe), textContent: title(e) }));
  const meta = [fmt.format(new Date(`${e.date}T12:00:00Z`)), ...(e.servings ? [tDiary.n(locale, 'servingsN', e.servings)] : []), ...(e.rating ? [tx('mine', { n: e.rating })] : []), ...(e.family ? [tx('family.badge')] : [])];
  const out: HTMLElement[] = [head, el('p', { className: 'muted small' }, el('time', { dateTime: e.date, textContent: meta[0] }), meta.length > 1 ? ` · ${meta.slice(1).join(' · ')}` : '')];
  for (const [k, v] of [['note', e.note], ['changes', e.changes]] as const) if (v) out.push(el('p', { className: 'diary-text' }, el('span', { className: 'muted', textContent: `${tx(k)}: ` }), v));
  if (e.collections.length) out.push(el('p', { className: 'muted small', textContent: `${tx('collections')}: ${e.collections.join(', ')}` }));
  if (e.photos.length) out.push(photoList(e, false));
  const name = title(e);
  out.push(el('div', { className: 'actions' },
    button(tx('edit'), 'btn small secondary', () => { editing = e.id; render(); focusIn(e.id, 'input'); }, `${tx('edit')}: ${name}`),
    button(tx('again'), 'btn small secondary', (b) => { b.disabled = true; return act(async () => {
      const next = makeEntry({ recipe: e.recipe, titles: e.titles, servings: e.servings, collections: e.collections, family: e.family }, Date.now());
      await save(next); replace(next); say(tx('added')); render(); focusIn(next.id, 'button');
    }); }, `${tx('again')}: ${name}`),
    button(tx('del'), 'btn small secondary', () => act(() => removeEntry(e)), `${tx('del')}: ${name}`)));
  return out;
}

async function removeEntry(e: Entry): Promise<void> {
  const photos: [string, Blob][] = [];
  for (const id of e.photos) { const b = await store.photo(id); if (b) photos.push([id, b]); } // без връзка не трием: отмяната щеше да върне записа без снимките
  const from = store;
  await from.remove(e.id);
  entries = entries.filter((x) => x.id !== e.id);
  say(tx('deleted'), async () => {
    if (from !== store) return;
    // ако междувременно записът е записан отново на друго място, той остава какъвто е: връщат се само снимките
    const now = (await from.load()).entries.find((x) => x.id === e.id);
    let back: Entry = now ?? { ...e, photos: [], updated: Date.now() };
    if (!now) await save(back);
    replace(back);
    for (const [id, blob] of photos) if (!back.photos.includes(id) && back.photos.length < MAX.photos) { back = await from.addPhoto(back, id, blob); replace(back); }
    say(tx(now ? 'restored.kept' : 'restored')); render(); focusIn(e.id, 'button');
  });
  render(); undoBtn.focus();
}

function form(e: Entry): HTMLElement {
  const field = (label: string, control: HTMLElement, wide = false, hint?: string) => el('label', { className: wide ? 'wide' : '' }, label, control, ...(hint ? [el('span', { className: 'muted', textContent: hint })] : []));
  const date = el('input', { type: 'date', name: 'date', value: e.date, required: true, min: '2000-01-01', max: dayOf(Date.now() + 86400e3) });
  const servings = el('input', { type: 'number', name: 'servings', value: e.servings ? String(e.servings) : '', min: '1', max: String(MAX.servings), step: '1', inputMode: 'numeric' });
  const rating = el('select', { name: 'rating' }, el('option', { value: '', textContent: tx('rating.none') }), ...[5, 4, 3, 2, 1].map((n) => el('option', { value: String(n), textContent: tx('rating.of', { n }) })));
  rating.value = e.rating ? String(e.rating) : '';
  const note = el('textarea', { name: 'note', rows: 3, maxLength: MAX.note, value: e.note }), changes = el('textarea', { name: 'changes', rows: 2, maxLength: MAX.changes, value: e.changes });
  const cols = el('input', { type: 'text', name: 'collections', value: e.collections.join(', '), maxLength: 420 });
  const family = el('input', { type: 'checkbox', className: 'ing-check', name: 'family', checked: e.family });
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', name: 'photo' });
  const photoStatus = el('p', { className: 'small' }); photoStatus.setAttribute('role', 'status');
  let base: Entry | null = e; // версията, върху която се пише; null – изтрита е другаде и „Запази“ я създава отново
  const current = () => entries.find((x) => x.id === e.id) ?? e;
  /** Написаното, но още незаписано, оцелява при добавяне на снимка */
  const typed = (): Entry => cleanEntry({ ...current(), date: isDay(date.value) ? date.value : current().date, servings: servings.value ? Number(servings.value) : null, rating: rating.value ? Number(rating.value) : null, note: note.value, changes: changes.value, collections: collectionList(cols.value), family: family.checked, updated: Date.now() })!;
  /** true – записано; при сблъсък, който не може да се събере, написаното остава във формата */
  const keepTyped = async (): Promise<Kept | null> => {
    const mine = typed();
    if (!base) { const again = { ...mine, photos: [] }; await save(again); base = again; return { entry: again, merged: false, lost: [] }; }
    try { const r = await commit(mine, base); base = r.entry; return r; } catch (err) {
      if (!(err instanceof DiaryConflict)) throw err;
      if (!err.current) { base = null; say(tx('clash.gone')); } else { base = err.current; say(tx('clash.long', { text: [err.current.note, err.current.changes].filter(Boolean).join(' · ') })); }
      return null;
    }
  };
  file.addEventListener('change', () => void act(async () => {
    const f = file.files?.[0]; if (!f) return;
    photoStatus.textContent = tx('photo.busy');
    try {
      if (current().photos.length >= MAX.photos) { photoStatus.textContent = tx('photo.max'); return; }
      const blob = await preparePhoto(f);
      const draft = await keepTyped(); if (!draft) { photoStatus.textContent = ''; return; }
      replace(await store.addPhoto(draft.entry, newId(), blob));
      say(told(draft, 'photo.added')); render(); focusIn(e.id, 'input[type=file]');
    } catch (err) { photoStatus.textContent = why(err); } finally { file.value = ''; }
  }));
  const f = el('form', { className: 'diary-form', noValidate: true },
    el('h3', { className: 'wide', textContent: title(e) }),
    field(tx('date'), date), field(tx('servings'), servings), field(tx('rating'), rating),
    field(tx('note'), note, true), field(tx('changes'), changes, true), field(tx('collections'), cols, true, tx('collections.hint')),
    el('label', { className: 'wide diary-tick' }, family, el('span', { textContent: tx('family') })),
    el('div', { className: 'wide' }, photoList(e, true), field(tx('photo.add'), file, false, tx('photo.hint')), photoStatus),
    el('div', { className: 'wide actions' }, el('button', { type: 'submit', className: 'btn small', textContent: tx('save') }),
      button(tx('cancel'), 'btn small secondary', () => { editing = null; render(); focusIn(e.id, 'button'); })));
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!isDay(date.value)) { say(tx('date.bad')); date.focus(); return; }
    void act(async () => { const r = await keepTyped(); if (!r) return; replace(r.entry); editing = null; say(told(r, 'saved')); render(); focusIn(e.id, 'button'); });
  });
  f.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); editing = null; render(); focusIn(e.id, 'button'); } });
  return f;
}

function options(select: HTMLSelectElement, values: string[]): void {
  const now = select.value;
  select.replaceChildren(select.options[0]!, ...values.map((v) => el('option', { value: v, textContent: v })));
  select.value = values.includes(now) ? now : '';
}
const field = (name: string) => filters.elements.namedItem(name) as HTMLInputElement & HTMLSelectElement;
function render(): void {
  options(field('collection'), collectionsOf(entries));
  options(field('year'), [...new Set(entries.map((e) => e.date.slice(0, 4)))].sort().reverse());
  const f = { q: field('q').value, collection: field('collection').value, rating: Number(field('rating').value), family: field('family').checked, year: field('year').value };
  const shown = filterEntries(entries, f, title);
  list.replaceChildren(...shown.map((e) => { const li = el('li', {}, ...(editing === e.id ? [form(e)] : view(e))); li.id = `e-${e.id}`; li.dataset.diaryEntry = e.id; return li; }));
  filters.hidden = !entries.length;
  const col = $('[data-diary-col]'); col.hidden = !f.collection;
  if (f.collection && col.dataset.of !== f.collection) { col.dataset.of = f.collection; $<HTMLInputElement>('[data-diary-col-name]').value = f.collection; }
  if (!f.collection) delete col.dataset.of;
  const empty = $('[data-diary-empty]'); empty.hidden = !!shown.length || !ready;
  empty.querySelector('span')!.textContent = tx(entries.length ? 'empty.filter' : 'empty');
}
filters.addEventListener('input', () => { editing = null; render(); });
filters.addEventListener('submit', (e) => e.preventDefault());
filters.addEventListener('reset', () => setTimeout(() => { editing = null; render(); }, 0));
const changeCollection = (to: string) => act(async () => {
  const from = field('collection').value; if (!from) return;
  const before = new Map(entries.map((e) => [e.id, e]));
  for (const e of retag(entries, from, to, Date.now())) try { replace((await commit(e, before.get(e.id)!)).entry); } catch (err) { if (!(err instanceof DiaryConflict)) throw err; if (!err.current) entries = entries.filter((x) => x.id !== e.id); }
  render(); field('collection').value = collectionList(to)[0] ?? ''; say(tx('col.done')); render();
});
$('[data-diary-col-save]').addEventListener('click', () => void changeCollection($<HTMLInputElement>('[data-diary-col-name]').value));
$('[data-diary-col-remove]').addEventListener('click', () => void changeCollection(''));
undoBtn.addEventListener('click', () => { const u = undo; if (u) void act(async () => { undo = null; undoBtn.hidden = true; await u(); }); });
retryBtn.addEventListener('click', () => void open());

/** Записи и снимки от един източник в текущото хранилище; повторно пускане не удвоява нищо */
async function takeIn(incoming: Entry[], photo: (id: string) => Promise<Blob | null>): Promise<{ added: number; updated: number; same: number }> {
  const to = store, plan = planImport(entries, incoming);
  // смяна на профила по средата спира всичко: нищо не отива в друго хранилище и нищо не се маха от браузъра
  const same = () => { if (store !== to) throw new Error(tx('err.storage')); };
  const writing = new Set(plan.write.map((e) => e.id));
  for (const inc of incoming) {
    same();
    const have = entries.find((e) => e.id === inc.id);
    let cur = have ?? inc;
    if (writing.has(inc.id)) { cur = { ...inc, photos: have?.photos ?? [] }; await save(cur); replace(cur); }
    for (const id of inc.photos) {
      if (cur.photos.length >= MAX.photos || (cur.photos.includes(id) && (await store.photo(id)))) continue;
      const blob = await photo(id);
      if (blob) { same(); cur = await to.addPhoto(cur, id, blob); replace(cur); }
    }
  }
  same();
  return plan;
}

$('[data-diary-export]').addEventListener('click', () => void act(async () => {
  say(tx('busy'));
  const photos: PhotoData[] = [];
  let missing = 0;
  for (const id of entries.flatMap((e) => e.photos)) { const b = await store.photo(id).catch(() => null); if (b) photos.push({ id, type: b.type, data: await toBase64(b) }); else missing++; }
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(makeFile(entries, photos, Date.now()))], { type: 'application/json' })), download: `${locale === 'bg' ? 'dnevnik' : 'cooking-diary'}-${dayOf(Date.now())}.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  say(tx(missing ? 'export.part' : 'export.done'));
}));
$<HTMLInputElement>('[data-diary-import]').addEventListener('change', (ev) => {
  const input = ev.target as HTMLInputElement, f = input.files?.[0];
  input.value = '';
  if (f) void act(async () => {
    const data = f.size <= 60 * 1024 * 1024 ? parseFile(await f.text()) : null;
    if (!data) { say(tx('import.bad')); return; }
    say(tx('busy'));
    try {
      let lost = 0; // снимка, която липсва във файла или не е снимка, не се подминава мълчаливо
      const r = await takeIn(data.entries, async (id) => { const p = data.photos.get(id); if (!p) lost++; return p ? preparePhoto(fromBase64(p.data, p.type)).catch((e) => { if (e instanceof DiaryError && (e.code === 'full' || e.code === 'storage')) throw e; lost++; return null; }) : null; });
      editing = null; render(); say(tx('import.done', r) + (data.skipped ? ` ${tx('import.skipped', { n: data.skipped })}` : '') + (lost ? ` ${tx('import.photos', { n: lost })}` : ''));
    } catch (err) { render(); say(tx('import.part', { why: why(err) })); }
  });
});

// ---------- гост → профил: само с изричен избор ----------
async function offerMove(): Promise<void> {
  const box = $('[data-diary-move]');
  const n = me && !moveLater ? (await guestStore.load()).entries.length : 0;
  box.hidden = !n;
  if (n) $('[data-diary-move-q]').textContent = tx('move.q', { name: me!.displayName });
}
$('[data-diary-move-no]').addEventListener('click', () => { moveLater = true; $('[data-diary-move]').hidden = true; });
$('[data-diary-move-yes]').addEventListener('click', () => void act(async () => {
  const target = store; if (target.owner === 'guest') return;
  say(tx('busy'));
  const guest = (await guestStore.load()).entries;
  try {
    await takeIn(guest, (id) => guestStore.photo(id));
    for (const e of guest) await guestStore.remove(e.id);
    say(tx('move.done'));
  } catch (err) { say(`${tx('move.part')} ${why(err)}`); }
  render(); await offerMove();
}));

async function open(): Promise<void> {
  const turn = ++draw;
  ready = false; entries = []; editing = null; urls.clear(); list.replaceChildren(); filters.reset();
  $('[data-diary-move]').hidden = true; warn(''); say(tx('loading'));
  const user = hasSessionHint() ? (await getMe()).user : null;
  if (turn !== draw) return;
  sync = user && syncOn('diary') ? await import('./sync-diary') : null; // F19: само при включена синхронизация
  if (turn !== draw) return;
  me = user; store = user ? (sync ? sync.syncStore(user.id) : accountStore(user.id)) : guestStore;
  syncLine();
  $('[data-diary-where]').textContent = tx(user ? 'where.account' : 'where.guest');
  try {
    const [got, k] = await Promise.all([store.load(), loadKitchen().catch(() => null)]);
    if (turn !== draw) return;
    entries = got.entries; if (k) recipes = byId(k);
    ready = true; say('');
    if (got.damaged) warn(tx('damaged'));
    const m = /^#e-([0-9a-f-]{36})$/.exec(location.hash);
    if (m && entries.some((e) => e.id === m[1])) editing = m[1]!;
    render();
    if (editing) { list.querySelector(`#e-${editing}`)?.scrollIntoView(); focusIn(editing, 'textarea'); }
    await offerMove();
  } catch { if (turn === draw) { say(tx('fail')); retryBtn.hidden = false; } }
}

// ---------- F19: копие в браузъра, чакащи промени и бележки с две версии ----------
let sync: typeof import('./sync-diary') | null = null;
function syncLine(): void {
  const box = $('[data-snc-diary]'); box.hidden = !sync || !me; if (!sync || !me) return;
  const line = $('[data-snc-line]'), text = sync.statusText(); if (line.textContent !== text) line.textContent = text;
  if (ready) sync.drawCopies($('[data-snc-copies]'), me.id, (slug, id) => { const e = entries.find((v) => v.id === id); return e ? title(e) : recipes.get(slug)?.n ?? slug; }, () => void redraw());
}
async function redraw(): Promise<void> {
  if (!sync || !ready || editing || busy) { syncLine(); return; }
  const from = store, got = await from.load();
  if (from !== store || editing || busy) return;
  const before = JSON.stringify(entries.map(({ updated: _, ...e }) => e)); entries = got.entries;
  if (before !== JSON.stringify(entries.map(({ updated: _, ...e }) => e))) render();
  syncLine();
}
document.addEventListener('profile-sync:status', syncLine);
document.addEventListener('profile-sync:changed', () => void redraw());

document.addEventListener('account:change', () => void open());
onGuestChange(() => { if (store === guestStore && !editing && !busy) void guestStore.load().then((g) => { entries = g.entries; render(); }); else if (me) void offerMove(); });
// изход или друг профил в друг раздел: нищо от предишния не остава на екрана
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !ready) return;
  if (!hasSessionHint()) { if (me) location.reload(); return; }
  void getMe(true).then((r) => { if ((r.user?.id ?? null) !== (me?.id ?? null)) location.reload(); });
});
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
void open();
