// F17: собствени снимки на госта. Само в IndexedDB на този браузър – никога не се изпращат без избор на посетителя и не влизат в сайта.
// Преди запис снимката се проверява по подписа на файла и се преначертава в canvas (по-малка, без EXIF и място на заснемане).
import { fit, PHOTO, sniffImage } from '../lib/diary/model';

export type PhotoError = 'type' | 'heic' | 'big' | 'broken' | 'full' | 'storage';
export class DiaryError extends Error { constructor(public code: PhotoError) { super(code); } }

export async function preparePhoto(file: Blob): Promise<Blob> {
  if (file.size > PHOTO.maxInput) throw new DiaryError('big');
  const kind = sniffImage(new Uint8Array(await file.slice(0, 32).arrayBuffer()));
  if (kind === 'heic') throw new DiaryError('heic');
  if (!kind) throw new DiaryError('type');
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new DiaryError('broken'); }
  try {
    for (let side: number = PHOTO.maxSide; side >= 400; side = Math.round(side * 0.75)) {
      const [w, h] = fit(bmp.width, bmp.height, side);
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = canvas.getContext('2d');
      if (!g) throw new DiaryError('broken');
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
      const out = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', PHOTO.quality));
      if (!out) throw new DiaryError('broken');
      if (out.size <= PHOTO.maxStored) return out;
    }
    throw new DiaryError('big');
  } finally { bmp.close(); }
}

export const toBase64 = (blob: Blob) => new Promise<string>((done, fail) => {
  const r = new FileReader();
  r.onload = () => done(String(r.result).split(',')[1] ?? '');
  r.onerror = () => fail(new DiaryError('broken'));
  r.readAsDataURL(blob);
});
export const fromBase64 = (data: string, type: string) => new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type });

// ArrayBuffer вместо Blob: WebKit не пази надеждно Blob в IndexedDB
interface Row { id: string; data: ArrayBuffer; type: string; at: number }
let opened: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  return (opened ??= new Promise<IDBDatabase>((done, fail) => {
    let q: IDBOpenDBRequest;
    try { q = indexedDB.open('cooking-diary', 1); } catch { return fail(new DiaryError('storage')); }
    q.onupgradeneeded = () => q.result.createObjectStore('photos', { keyPath: 'id' });
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); opened = null; }; done(q.result); };
    q.onerror = q.onblocked = () => fail(new DiaryError('storage'));
  }).catch((e) => { opened = null; throw e; }));
}
/** Готово е чак когато транзакцията приключи; прекъсната не оставя половин запис */
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise<T>((done, fail) => {
    const failed = (e: DOMException | null | undefined) => fail(new DiaryError(e?.name === 'QuotaExceededError' ? 'full' : 'storage'));
    try {
      const tx = d.transaction('photos', mode), req = work(tx.objectStore('photos'));
      tx.oncomplete = () => done(req.result);
      tx.onabort = tx.onerror = () => failed(tx.error ?? req.error);
    } catch (e) { failed(e as DOMException); }
  });
}
export async function photoPut(id: string, blob: Blob): Promise<void> {
  const data = await blob.arrayBuffer();
  await run('readwrite', (s) => s.put({ id, data, type: blob.type, at: Date.now() } satisfies Row));
}
export async function photoGet(id: string): Promise<Blob | null> {
  const row = await run<Row | undefined>('readonly', (s) => s.get(id));
  return row ? new Blob([row.data], { type: row.type }) : null;
}
export const photoDelete = (id: string) => run('readwrite', (s) => s.delete(id));
/** Маха снимки, останали без запис (прекъснат запис); пресните не се пипат – друг раздел може да ги записва в момента */
export async function photoSweep(used: Set<string>): Promise<void> {
  const rows = await run<Row[]>('readonly', (s) => s.getAll());
  for (const r of rows) if (!used.has(r.id) && Date.now() - r.at > 3600e3) await photoDelete(r.id);
}
