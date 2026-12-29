// F19: дневникът на влезлия, когато синхронизацията е включена. Записите имат копие в този браузър, затова се отварят и променят и без връзка;
// промяната влиза в опашката и се праща, когато може. Страницата (diary-page.ts) не знае за разликата – това е същият DiaryStore.
import { locale } from '../i18n/client';
import { tSync } from '../i18n/features/sync';
import { cleanEntry, DiaryConflict, MAX, sameEntry, type Entry } from '../lib/diary/model';
import { change, keyOf, view, type Data } from '../lib/sync/core';
import { ApiError, api } from './account';
import { photoDelete, photoGet, photoPut } from './diary-photos';
import { accountStore, type DiaryStore } from './diary-store';
import { diaryData, load, mutate, queue, run, status } from './sync-run';
import { syncOn } from './sync-flag';

const offline = (e: unknown) => !(e instanceof ApiError) || e.status >= 500;
export function syncStore(userId: number): DiaryStore {
  const direct = accountStore(userId), gone = new Set<string>(); // изтритите на тази страница: само те могат да се върнат с „Отмени“
  const key = (id: string) => `u${userId}:${id}`;
  const mirror = (): Entry[] => {
    const s = load(userId), notes = view(s, 'note'), photos = new Map<string, string[]>();
    for (const [id, p] of [...Object.entries(view(s, 'photo')), ...Object.entries(s.photos)]) photos.set(p.entry, [...(photos.get(p.entry) ?? []), id]);
    return Object.entries(view(s, 'diary')).flatMap(([id, d]) => {
      const at = s.mine[keyOf('diary', id)]?.at ?? s.objs[keyOf('diary', id)]?.at ?? 0;
      return cleanEntry({ ...d, id, note: notes[id]?.note ?? '', changes: notes[id]?.changes ?? '', photos: photos.get(id) ?? [], updated: at }) ?? [];
    });
  };
  let shown = new Map<string, Entry>(), first = true;
  return {
    owner: userId,
    async load() {
      if (first) await Promise.race([run(), new Promise((r) => setTimeout(r, 5000))]); // после страницата се опреснява от събитието след всяка синхронизация
      first = false;
      let entries = mirror();
      // каквото не се пази тук (бележки, снимки), се чете направо от профила; без връзка се вижда само останалото
      if (!syncOn('notes') || !syncOn('photos')) {
        const full = await direct.load().then((r) => new Map(r.entries.map((e) => [e.id, e])), () => null);
        entries = entries.map((e) => { const f = full?.get(e.id); return { ...e, ...(syncOn('notes') || !f ? {} : { note: f.note, changes: f.changes }), ...(syncOn('photos') || !f ? {} : { photos: f.photos }) }; });
      }
      shown = new Map(entries.map((e) => [e.id, e]));
      return { entries, damaged: 0 };
    },
    async save(e, base) {
      if (base) { // друг раздел на същия браузър; промените от други устройства се събират при синхронизацията
        const full = syncOn('notes') ? null : (await direct.load().catch(() => null))?.entries.find((x) => x.id === e.id), now = mirror().find((x) => x.id === e.id), seen = shown.get(e.id);
        const cur = now && (syncOn('notes') ? now : { ...now, note: full?.note ?? seen?.note ?? '', changes: full?.changes ?? seen?.changes ?? '' });
        if (!cur || !sameEntry(cur, base)) { if (cur) shown.set(e.id, cur); throw new DiaryConflict(cur ?? null); }
      }
      const was = shown.get(e.id), noted = (was?.note ?? '') !== e.note || (was?.changes ?? '') !== e.changes, restore = gone.delete(e.id);
      if (noted && !syncOn('notes')) await direct.save(e); // без избраните „Бележки“ бележката не остава в браузъра: нужна е връзка
      let kept = queue('diary', e.id, diaryData(e), restore);
      if (noted && syncOn('notes')) kept = queue('note', e.id, { note: e.note, changes: e.changes, recipe: e.recipe }, restore) && kept;
      shown.set(e.id, e);
      return kept;
    },
    async remove(id) {
      queue('diary', id, null); gone.add(id); shown.delete(id);
      mutate(userId, (s) => {
        const { [keyOf('note', id)]: _n, ...mine } = s.mine, objs = Object.fromEntries(Object.entries(s.objs).filter(([k, o]) => k !== keyOf('note', id) && !(k.startsWith('photo/') && o.data?.entry === id)));
        for (const [p, x] of Object.entries(s.photos)) if (x.entry === id) void photoDelete(key(p)).catch(() => {});
        return { ...s, mine, objs, photos: Object.fromEntries(Object.entries(s.photos).filter(([, x]) => x.entry !== id)) };
      });
    },
    async addPhoto(e, photoId, blob) {
      const next = { ...e, photos: [...e.photos.filter((p) => p !== photoId), photoId] };
      try {
        await run();
        if (load(userId).mine[keyOf('diary', e.id)]) throw new TypeError('чака връзка');
        await direct.addPhoto(e, photoId, blob);
        mutate(userId, (s) => (syncOn('photos') ? { ...s, objs: { ...s.objs, [keyOf('photo', photoId)]: { ver: 0, at: Date.now(), data: { entry: e.id, bytes: blob.size } } } } : s));
      } catch (err) {
        if (!syncOn('photos') || !offline(err)) throw err;
        if (next.photos.length > MAX.photos) throw err;
        await photoPut(key(photoId), blob);
        mutate(userId, (s) => ({ ...s, photos: { ...s.photos, [photoId]: { entry: e.id } } }));
      }
      shown.set(e.id, next);
      return next;
    },
    async photo(id) { return load(userId).photos[id] ? photoGet(key(id)) : direct.photo(id); },
    async deletePhoto(e, photoId) {
      const next = { ...e, photos: e.photos.filter((p) => p !== photoId) };
      if (load(userId).photos[photoId]) { mutate(userId, (s) => { const { [photoId]: _, ...photos } = s.photos; return { ...s, photos }; }); await photoDelete(key(photoId)); }
      else if (syncOn('photos')) queue('photo', photoId, null);
      else await direct.deletePhoto(e, photoId);
      shown.set(e.id, next);
      return next;
    },
  };
}

// ---------- бележки с две версии ----------
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const x = (k: Parameters<typeof tSync>[1], p?: Record<string, string | number>) => tSync(locale, k, p);
const join = (a: string, b: string) => (!b || a.includes(b) ? a : a ? `${a}\n\n${b}` : b);
/** Втората версия стои над списъка, докато човекът не избере: добавяне към бележката или махане */
export function drawCopies(box: HTMLElement, userId: number, titleOf: (slug: string, id: string) => string, again: () => void): void {
  const s = load(userId), notes = view(s, 'note'), diary = view(s, 'diary');
  box.replaceChildren(...Object.entries(view(s, 'copy')).map(([id, c]) => {
    const alive = !!diary[c.entry], name = titleOf(c.recipe, c.entry), now: Data = notes[c.entry] ?? { note: '', changes: '' };
    const merged = { note: join(now.note, c.note), changes: join(now.changes, c.changes) }, fits = merged.note.length <= MAX.note && merged.changes.length <= MAX.changes;
    const act = (text: string, cls: string, fn: () => void) => { const b = el('button', { type: 'button', className: cls, textContent: text }); b.setAttribute('aria-label', `${text}: ${name}`); b.addEventListener('click', () => { fn(); again(); box.querySelector<HTMLElement>('button')?.focus(); }); return b; };
    const drop = () => queue('copy', id, null);
    const p = el('div', { className: 'notice' }, el('p', { textContent: x(alive ? 'copy.lead' : 'copy.gone', { name }) }), el('p', { className: 'diary-text', textContent: [c.note, c.changes].filter(Boolean).join('\n') }),
      ...(alive && !fits ? [el('p', { className: 'small', textContent: x('copy.long') })] : []),
      el('div', { className: 'actions' }, ...(alive && fits ? [act(x('copy.join'), 'btn small', () => { mutate(userId, (st) => change(st, 'note', c.entry, { ...merged, recipe: c.recipe }, Date.now())); drop(); })] : []), act(x('copy.drop'), 'btn small secondary', drop)));
    p.dataset.sncCopy = id;
    return p;
  }));
  box.hidden = !box.children.length;
}
export function statusText(): string {
  const s = status();
  if (s.phase === 'off') return '';
  const at = s.at ? new Intl.DateTimeFormat(locale === 'bg' ? 'bg-BG' : 'en-GB', { hour: '2-digit', minute: '2-digit', ...(Date.now() - s.at > 864e5 ? { day: 'numeric', month: 'long' } : {}) }).format(s.at) : '';
  return s.phase === 'done' ? (s.pending ? x('st.pending') : x('st.done', { at })) : x(`st.${s.phase}`, { at });
}
