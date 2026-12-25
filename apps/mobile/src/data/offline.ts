// Снимките на устройството: вградени в приложението, изрично свалени пакети и временен кеш (него го държи expo-image).
import { Directory, File, Paths } from 'expo-file-system';
import * as Network from 'expo-network';
import { LOCALES, type Detail } from '../core/contract';
import { bundledImages } from './bundled-images';
import { loadDetail, request, summary } from './catalog';
import { CONTENT_BASE } from './config';
import { all, one, run, touch, useLive } from './db';
import { getSettings } from './settings';

const dir = new Directory(Paths.document, 'offline');
let names = new Set<string>();
export const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
export function initOffline(): void {
  if (!dir.exists) dir.create({ intermediates: true });
  names = new Set(dir.list().filter((f): f is File => f instanceof File && !f.name.endsWith('.part')).map((f) => f.name));
}
/** Най-малката ширина, която стига; ако искаме по-голяма, но на устройството има друга – тя. */
export function pick(src: readonly (readonly [number, string])[], width: number): string {
  const want = (src.find(([w]) => w >= width) ?? src[src.length - 1])[1];
  return onDevice(want) ? want : (src.find(([, u]) => onDevice(u))?.[1] ?? want);
}
export const onDevice = (path: string): boolean => fileName(path) in bundledImages || names.has(fileName(path));
export function imageSource(path: string): number | { uri: string; cacheKey?: string } {
  const n = fileName(path);
  if (n in bundledImages) return bundledImages[n];
  return names.has(n) ? { uri: new File(dir, n).uri } : { uri: CONTENT_BASE + path, cacheKey: n };
}

/** Кадрите в пакета: всички снимки на рецептата в размера за екран на телефон. Еднакви са за двата езика. */
export const packFiles = (d: Detail): string[] => [...new Set(d.photos.map((p) => (p.src.find(([w]) => w >= 800) ?? p.src[p.src.length - 1])[1]))];

export interface Progress { done: number; total: number; error?: 'cancelled' | 'space' | 'network' | 'wifi' }
const active = new Map<string, { progress: Progress; abort: AbortController }>();
const set = (id: string, progress: Progress) => { const a = active.get(id); if (a) { a.progress = progress; touch('offline'); } };

export type OfflineStatus = { state: 'none' } | { state: 'bundled' } | { state: 'ready'; bytes: number } | ({ state: 'loading' | 'error' } & Progress);
const errors = new Map<string, Progress>();
export function offlineStatus(id: string): OfflineStatus {
  const a = active.get(id);
  if (a) return { state: 'loading', ...a.progress };
  const row = one<{ files: string; bytes: number }>('SELECT files, bytes FROM offline WHERE id = ?', id);
  if (row) return (JSON.parse(row.files) as string[]).every(onDevice) ? { state: 'ready', bytes: row.bytes } : { state: 'error', done: 0, total: 0, error: 'network' };
  const e = errors.get(id);
  if (e) return { state: 'error', ...e };
  const s = summary('bg', id) ?? summary('en', id);
  return s && bundledIds().has(id) ? { state: 'bundled' } : { state: 'none' };
}
const bundledIds = () => new Set<string>((require('../../assets/catalog/version.json') as { offlineIds: string[] }).offlineIds);
export const useOfflineStatus = (id: string) => useLive(['offline', 'catalog'], () => offlineStatus(id), [id]);
export const offlineIds = (): string[] => [...new Set([...all<{ id: string }>('SELECT id FROM offline ORDER BY at DESC').map((r) => r.id), ...bundledIds()])];
export const useOfflineIds = () => useLive(['offline', 'catalog'], offlineIds);
export const usedBytes = (): number => dir.list().reduce((n, f) => n + (f instanceof File ? (f.size ?? 0) : 0), 0);

/** Размерът, който ще се свали (без вече наличното), по отговорите на сайта. */
export async function estimate(d: Detail): Promise<number> {
  const sizes = await Promise.all(packFiles(d).filter((p) => !onDevice(p)).map(async (p) => {
    const r = await request(CONTENT_BASE + p, { method: 'HEAD' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Number(r.headers.get('content-length') ?? 0);
  }));
  return sizes.reduce((a, b) => a + b, 0);
}

export async function onWifi(): Promise<boolean> {
  const s = await Network.getNetworkStateAsync();
  return s.type === Network.NetworkStateType.WIFI || s.type === Network.NetworkStateType.ETHERNET;
}

export const cancelDownload = (id: string) => active.get(id)?.abort.abort();
export async function download(id: string, needBytes = 0): Promise<void> {
  if (active.has(id)) return;
  errors.delete(id);
  const stop = (error: Progress['error']) => { errors.set(id, { done: 0, total: 0, error }); touch('offline'); };
  if (getSettings().wifiOnly && !(await onWifi())) return stop('wifi');
  if (Paths.availableDiskSpace < needBytes + 20e6) return stop('space');
  const abort = new AbortController();
  active.set(id, { progress: { done: 0, total: 0 }, abort });
  touch('offline');
  const fresh: string[] = [];
  try {
    const details: Detail[] = [];
    for (const l of LOCALES) if (summary(l, id)) details.push((await loadDetail(l, id)).detail);
    const files = [...new Set(details.flatMap(packFiles))];
    let done = 0;
    set(id, { done, total: files.length });
    const queue = files.slice();
    const worker = async () => {
      for (let p = queue.shift(); p; p = queue.shift()) {
        if (!onDevice(p)) { await tryImage(p, abort.signal); fresh.push(fileName(p)); }
        set(id, { done: ++done, total: files.length });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    // „Готова офлайн“ едва след като всеки файл е на мястото си.
    for (const p of files) if (!(fileName(p) in bundledImages)) { const f = new File(dir, fileName(p)); if (!f.exists || !f.size) throw new Error('missing'); }
    const bytes = files.reduce((n, p) => n + (names.has(fileName(p)) ? (new File(dir, fileName(p)).size ?? 0) : 0), 0);
    run('INSERT OR REPLACE INTO offline (id, files, bytes, at) VALUES (?, ?, ?, ?)', id, JSON.stringify(files), bytes, Date.now());
    if (!one('SELECT 1 AS x FROM offline WHERE id = ?', id)) throw new Error('ENOSPC');
  } catch (e) {
    const cancelled = abort.signal.aborted;
    abort.abort();
    dropUnused(fresh);
    errors.set(id, { done: 0, total: 0, error: cancelled ? 'cancelled' : /space|ENOSPC/i.test(String(e)) ? 'space' : 'network' });
  } finally { active.delete(id); touch('offline'); }
}

/** Един изпуснат файл при слаба мрежа не проваля целия пакет: до три опита. Липсващ файл и пълен диск не се повтарят. */
async function tryImage(path: string, signal: AbortSignal): Promise<void> {
  for (let i = 1; ; i++) {
    try { return await fetchImage(path, signal); } catch (e) {
      if (i === 3 || signal.aborted || /HTTP 4|space|ENOSPC/i.test(String(e))) throw e;
      await new Promise((r) => setTimeout(r, i * 800));
    }
  }
}
async function fetchImage(path: string, signal: AbortSignal): Promise<void> {
  const r = await fetch(CONTENT_BASE + path, { signal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const bytes = new Uint8Array(await r.arrayBuffer());
  const size = Number(r.headers.get('content-length') ?? 0);
  // WebP: „RIFF….WEBP“; недовършен или чужд отговор не се записва.
  if (bytes.length < 100 || (size && size !== bytes.length) || String.fromCharCode(...bytes.slice(0, 4), ...bytes.slice(8, 12)) !== 'RIFFWEBP') throw new Error('image');
  if (signal.aborted) throw new Error('aborted');
  const n = fileName(path);
  const part = new File(dir, `${n}.part`);
  if (part.exists) part.delete();
  // writeSync, не write: асинхронният запис се надбягваше с преместването и оставяше празни файлове.
  part.create(); part.writeSync(bytes);
  if (part.size !== bytes.length) throw new Error('ENOSPC');
  const target = new File(dir, n);
  if (target.exists) target.delete();
  part.moveSync(target);
  names.add(n);
}

/** Трие само файлове, към които не сочи друг пакет. */
function dropUnused(list: readonly string[]): void {
  const used = new Set(all<{ files: string }>('SELECT files FROM offline').flatMap((r) => (JSON.parse(r.files) as string[]).map(fileName)));
  for (const n of list) if (!used.has(n)) { const f = new File(dir, n); if (f.exists) f.delete(); names.delete(n); }
}
export function removeOffline(id: string): void {
  const row = one<{ files: string }>('SELECT files FROM offline WHERE id = ?', id);
  errors.delete(id);
  run('DELETE FROM offline WHERE id = ?', id);
  if (row) dropUnused((JSON.parse(row.files) as string[]).map(fileName));
  touch('offline');
}
/** След обновяване на каталога: спрените рецепти губят и свалените си снимки; остатъци от прекъснато сваляне се чистят. */
export function tidyOffline(): void {
  if (active.size) return; // още се сваля: готовите дотук снимки не са остатъци
  for (const { id } of all<{ id: string }>('SELECT id FROM offline')) if (!summary('bg', id) && !summary('en', id)) removeOffline(id);
  for (const f of dir.list()) if (f instanceof File && f.name.endsWith('.part')) f.delete();
  dropUnused([...names]);
}
