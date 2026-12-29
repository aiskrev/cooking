// F17: едно и също действие за гост (този браузър) и за профил (частен API). Данните на профила не се пазят в браузъра,
// затова след изход или друг профил от тях не остава нищо.
import { DiaryConflict, emptyDiary, parseDiary, put, remove, sameEntry, type Entry } from '../lib/diary/model';
import { ApiError, api } from './account';
import { keepGet, keepRaw, keepSet, onKeepChange } from './keep';
import { fromBase64, photoDelete, photoGet, photoPut, photoSweep, toBase64 } from './diary-photos';

export interface DiaryStore {
  owner: 'guest' | number;
  load(): Promise<{ entries: Entry[]; damaged: number }>;
  /** false – записано е само докато страницата е отворена. base – версията, отворена за редакция: ако другаде е променена или изтрита, хвърля DiaryConflict */
  save(e: Entry, base?: Entry): Promise<boolean>;
  remove(id: string): Promise<void>;
  addPhoto(e: Entry, photoId: string, blob: Blob): Promise<Entry>;
  photo(photoId: string): Promise<Blob | null>;
  deletePhoto(e: Entry, photoId: string): Promise<Entry>;
}

function read() {
  const raw = keepRaw('cooking-diary');
  return { raw, ...(raw === undefined ? { diary: emptyDiary(), damaged: 0 } : parseDiary(raw)) };
}
/** Всяка промяна чете наново: друг раздел може да е писал. Повреденото се пази отделно, преди да се презапише. */
function change(fn: (d: ReturnType<typeof read>['diary']) => ReturnType<typeof read>['diary']): boolean {
  const now = read();
  if (now.damaged && keepGet('cooking-diary-damaged') === undefined) keepSet('cooking-diary-damaged', undefined, now.raw);
  return keepSet('cooking-diary', undefined, fn(now.diary));
}

export const guestStore: DiaryStore = {
  owner: 'guest',
  async load() {
    const { diary, damaged } = read();
    if (!damaged) void photoSweep(new Set(diary.entries.flatMap((e) => e.photos))).catch(() => {});
    return { entries: diary.entries, damaged };
  },
  async save(e, base) {
    const now = base && read().diary.entries.find((x) => x.id === e.id);
    if (base && (!now || !sameEntry(now, base))) throw new DiaryConflict(now ?? null);
    return change((d) => put(d, now ? { ...e, photos: now.photos } : e));
  },
  async remove(id) {
    const photos = read().diary.entries.find((e) => e.id === id)?.photos ?? [];
    change((d) => remove(d, id, Date.now()));
    for (const p of photos) await photoDelete(p).catch(() => {});
  },
  async addPhoto(e, photoId, blob) {
    await photoPut(photoId, blob); // първо снимката: при провал записът остава какъвто беше
    const now = read().diary.entries.find((x) => x.id === e.id) ?? e, next = { ...now, photos: [...now.photos.filter((p) => p !== photoId), photoId], updated: Date.now() };
    change((d) => put(d, next));
    return next;
  },
  photo: photoGet,
  async deletePhoto(e, photoId) {
    const now = read().diary.entries.find((x) => x.id === e.id) ?? e, next = { ...now, photos: now.photos.filter((p) => p !== photoId), updated: Date.now() };
    change((d) => put(d, next));
    await photoDelete(photoId).catch(() => {});
    return next;
  },
};
export const onGuestChange = (fn: () => void) => onKeepChange('cooking-diary', fn);

const base = '/api/account/diary';
export function accountStore(userId: number): DiaryStore {
  return {
    owner: userId,
    async load() { return { entries: (await api<{ entries: Entry[] }>(base)).entries, damaged: 0 }; },
    async save(e, from) {
      try { await api(`${base}/${e.id}`, 'PUT', { ...e, owner: userId, ...(from ? { base: from.updated } : {}) }); } catch (err) {
        if (!(err instanceof ApiError) || !['changed', 'gone'].includes(err.code ?? '')) throw err;
        throw new DiaryConflict(err.code === 'gone' ? null : ((await this.load()).entries.find((x) => x.id === e.id) ?? null));
      }
      return true;
    },
    async remove(id) { await api(`${base}/${id}`, 'DELETE'); },
    async addPhoto(e, photoId, blob) {
      await api(`${base}/${e.id}/photos/${photoId}`, 'PUT', { data: await toBase64(blob), owner: userId });
      return { ...e, photos: [...e.photos.filter((p) => p !== photoId), photoId] };
    },
    async photo(photoId) {
      const r = await fetch(`${base}/photos/${photoId}`, { credentials: 'same-origin', cache: 'no-store' });
      return r.ok ? r.blob() : null;
    },
    async deletePhoto(e, photoId) { await api(`${base}/photos/${photoId}`, 'DELETE'); return { ...e, photos: e.photos.filter((p) => p !== photoId) }; },
  };
}
export { fromBase64 };
