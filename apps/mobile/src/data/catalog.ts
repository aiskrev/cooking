// Каталогът: вграден при инсталиране, после обновяван от /mobile/v1. Сменя се наведнъж, в една транзакция и само след проверка.
import * as Network from 'expo-network';
import { Asset } from 'expo-asset';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { isTime, parseDetail, parseIndex, parseManifest, LOCALES, type Detail, type FileRef, type Index, type Locale, type Manifest, type Summary } from '../core/contract';
import { ftsQuery, searchText } from '../core/search';
import { CONTENT_BASE, mark, timed } from './config';
import { all, db, getMeta, one, run, setMeta, touch } from './db';

type Head = Omit<Index, 'recipes'>;
interface Loaded { head: Head; list: Summary[]; byId: Map<string, Summary> }
const memory = new Map<Locale, Loaded>();

export function catalog(locale: Locale): Loaded {
  let c = memory.get(locale);
  if (!c) {
    c = timed('каталогът от базата', () => {
      // Един низ вместо ред по ред: всяко минаване между базата и кода струва време при всяко отваряне.
      const list = JSON.parse(one<{ x: string }>("SELECT '[' || COALESCE(group_concat(body, ','), '') || ']' AS x FROM (SELECT body FROM recipe WHERE locale = ? ORDER BY pos)", locale)!.x) as Summary[];
      return { head: JSON.parse(getMeta(`head.${locale}`)!) as Head, list, byId: new Map(list.map((r) => [r.id, r])) };
    });
    memory.set(locale, c);
  }
  return c;
}
/** null: рецептата е спряна от публикуване (или още не е в каталога на устройството). */
export const summary = (locale: Locale, id: string): Summary | null => catalog(locale).byId.get(id) ?? null;

export const search = (locale: Locale, q: string): Summary[] => (q.trim() ? timed(`търсене „${q}“`, () => find(locale, q)) : catalog(locale).list);
function find(locale: Locale, q: string): Summary[] {
  const c = catalog(locale);
  const query = ftsQuery(q, c.head.aliases);
  if (!query) return c.list;
  const hits = all<{ id: string }>('SELECT id FROM search WHERE search MATCH ? AND locale = ? ORDER BY bm25(search, 0, 0, 10, 4, 1)', query, locale);
  return hits.map((h) => c.byId.get(h.id)).filter((x): x is Summary => !!x);
}

/** Включва проверен индекс. Махнатите рецепти изчезват от каталога, търсенето и готовите текстове; личните данни остават. */
function activate(manifest: Manifest, indexes: Record<Locale, Index>, details?: Record<Locale, Record<string, string>>): void {
  db.withTransactionSync(() => {
    for (const locale of LOCALES) {
      const { recipes, ...head } = indexes[locale];
      setMeta(`head.${locale}`, JSON.stringify(head));
      run('DELETE FROM recipe WHERE locale = ?', locale);
      run('DELETE FROM search WHERE locale = ?', locale);
      // По една заявка за група редове: по една за всеки ред правеше първото пускане с десетина секунди по-бавно.
      const json = JSON.stringify;
      for (let from = 0; from < recipes.length; from += 100) {
        const part = recipes.slice(from, from + 100);
        run("INSERT INTO recipe (locale, id, pos, body) SELECT ?, json_extract(value, '$[0]'), ? + key, json_extract(value, '$[1]') FROM json_each(?)", locale, from, json(part.map((r) => [r.id, json(r)])));
        run("INSERT INTO search (locale, id, title, rest, extra) SELECT ?, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]') FROM json_each(?)", locale, json(part.map((r) => { const x = searchText(r); return [r.id, x.title, x.rest, x.extra]; })));
        const texts = part.flatMap((r) => { const body = details?.[locale][r.id]; return body ? [[r.id, r.detail.sha256, body]] : []; });
        if (texts.length) run("INSERT OR REPLACE INTO detail (locale, id, sha, body) SELECT ?, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?)", locale, json(texts));
      }
      run('DELETE FROM detail WHERE locale = ? AND id NOT IN (SELECT id FROM recipe WHERE locale = ?)', locale, locale);
    }
    setMeta('release', manifest.releaseId);
    // Отпечатъкът на стария manifest вече не описва каталога в базата: иначе след обновяване на приложението сайтът отговаря „без промяна“.
    setMeta('etag', null);
    setMeta('generatedAt', manifest.generatedAt);
  });
  memory.clear();
  touch('catalog');
}

/** При първо отваряне и след обновяване на приложението с по-нов вграден каталог. */
export async function loadBundled(): Promise<void> {
  // Ако новото вградено издание не може да се прочете, наличният каталог остава.
  try { await readBundled(); } catch (e) { if (!getMeta('generatedAt')) throw e; }
}
async function readBundled(): Promise<void> {
  const built = require('../../assets/catalog/version.json') as { releaseId: string; generatedAt: string };
  const have = getMeta('generatedAt');
  if (isTime(have) && have >= built.generatedAt) return;
  const at = performance.now();
  const asset = await Asset.fromModule(require('../../assets/catalog/catalog.pack')).downloadAsync();
  const text = await new File(asset.localUri!).text();
  mark('каталогът е прочетен', at);
  const pack = JSON.parse(text);
  mark('каталогът е разчетен', at);
  const manifest = parseManifest(pack.manifest);
  const indexes = Object.fromEntries(LOCALES.map((l) => [l, parseIndex(pack.indexes[l], l, manifest.locales[l].count)])) as Record<Locale, Index>;
  mark('каталогът е проверен', at);
  activate(manifest, indexes, pack.details);
  mark('вграденият каталог е записан', at);
}

// ---------- Мрежа ----------
export class HttpError extends Error { status: number; constructor(status: number) { super(`HTTP ${status}`); this.status = status; } }
const TIMEOUT = 20_000;
export async function request(url: string, init: RequestInit = {}, timeout = TIMEOUT): Promise<Response> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), timeout);
  try { return await fetch(url, { ...init, signal: c.signal }); } finally { clearTimeout(t); }
}
async function fetchRef(ref: FileRef): Promise<string> {
  const r = await request(CONTENT_BASE + ref.url);
  if (!r.ok) throw new HttpError(r.status);
  const body = await r.text();
  if ((await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, body)) !== ref.sha256) throw new Error('sha256');
  return body;
}

export type SyncState = { state: 'idle' | 'running' | 'ok' | 'offline' | 'unavailable' | 'unsupported' | 'failed'; at?: number };
let shown: SyncState | null = null;
const saved = (): SyncState => { try { const s: SyncState = JSON.parse(getMeta('sync') ?? '{"state":"idle"}'); return s.state === 'running' ? { ...s, state: 'idle' } : s; } catch { return { state: 'idle' }; } };
export const syncState = (): SyncState => shown ?? saved();
// „Проверка…“ не се записва: спряно по средата приложение не бива да изглежда, че още проверява.
const setSync = (s: SyncState) => { shown = { at: syncState().at, ...s }; if (s.state !== 'running') setMeta('sync', JSON.stringify(shown)); touch('sync'); };

let running: Promise<SyncState> | null = null;
/** Проверява за нова версия. При всякаква грешка остава последният годен каталог. */
export const sync = (force = false): Promise<SyncState> => (running ??= doSync(force).finally(() => { running = null; }));
const CHECK_EVERY = 30 * 60_000;

async function doSync(force: boolean): Promise<SyncState> {
  const last = syncState();
  if (!force && last.at && Math.abs(Date.now() - last.at) < CHECK_EVERY) return last;
  setSync({ state: 'running' });
  const end = (s: SyncState) => { setSync(s); return s; };
  try {
    for (let attempt = 0; ; attempt++) {
      const etag = getMeta('etag');
      const r = await request(`${CONTENT_BASE}/mobile/v1/manifest.json`, { headers: etag && attempt === 0 ? { 'If-None-Match': etag } : {}, cache: 'no-store' });
      if (r.status === 304) return end({ state: 'ok', at: Date.now() });
      if (r.status === 404) return end({ state: 'unavailable' });
      if (!r.ok) throw new HttpError(r.status);
      const manifest = parseManifest(await r.json());
      if (manifest.releaseId !== getMeta('release')) {
        try {
          const indexes = {} as Record<Locale, Index>;
          for (const l of LOCALES) indexes[l] = parseIndex(JSON.parse(await fetchRef(manifest.locales[l].index)), l, manifest.locales[l].count);
          activate(manifest, indexes);
        } catch (e) {
          // Между manifest и индекса може да е пуснато ново издание: още един опит от началото, после – отказ.
          if (e instanceof HttpError && e.status === 404 && attempt === 0) continue;
          throw e;
        }
      }
      setMeta('etag', r.headers.get('etag'));
      return end({ state: 'ok', at: Date.now() });
    }
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    if (/unsupported-schema/.test(m)) return end({ state: 'unsupported' });
    // Видът на грешката при липса на мрежа е различен на всяка платформа, затова се пита самата система.
    const net = await Network.getNetworkStateAsync().catch(() => null);
    const none = net?.isConnected === false || net?.isInternetReachable === false;
    return end({ state: none || e instanceof TypeError || (e as Error)?.name === 'AbortError' ? 'offline' : 'failed' });
  }
}

/** Пълният текст на рецептата: от базата, а ако е сменена – от сайта. Без връзка остава предишният текст. */
export async function loadDetail(locale: Locale, id: string): Promise<{ detail: Detail; stale: boolean }> {
  const read = () => one<{ sha: string; body: string }>('SELECT sha, body FROM detail WHERE locale = ? AND id = ?', locale, id);
  const have = read();
  const s = summary(locale, id);
  if (!s) throw new Error('unpublished');
  if (have && have.sha === s.detail.sha256) return { detail: JSON.parse(have.body), stale: false };
  const get = async (ref: FileRef) => {
    const body = await fetchRef(ref);
    const detail = parseDetail(JSON.parse(body), id, locale);
    run('INSERT OR REPLACE INTO detail (locale, id, sha, body) VALUES (?, ?, ?, ?)', locale, id, ref.sha256, body);
    return { detail, stale: false };
  };
  try {
    try { return await get(s.detail); } catch (e) {
      if (!(e instanceof HttpError && e.status === 404)) throw e;
      await sync(true); // старият файл е махнат с ново издание
      const fresh = summary(locale, id);
      if (!fresh) throw new Error('unpublished');
      return await get(fresh.detail);
    }
  } catch (e) {
    if ((e as Error).message === 'unpublished' || !have) throw e;
    return { detail: JSON.parse(have.body), stale: true };
  }
}
/** Синхронно, ако текстът вече е на устройството. */
export const cachedDetail = (locale: Locale, id: string): Detail | null => {
  const s = summary(locale, id);
  const r = s && one<{ sha: string; body: string }>('SELECT sha, body FROM detail WHERE locale = ? AND id = ?', locale, id);
  return r && r.sha === s!.detail.sha256 ? (JSON.parse(r.body) as Detail) : null;
};
/** След ново издание: сменените текстове се свалят, за да се отварят и без интернет. Връща колко още липсват. */
export async function fetchMissing(): Promise<number> {
  let left = 0;
  for (const l of LOCALES) {
    const sha = new Map(all<{ id: string; sha: string }>('SELECT id, sha FROM detail WHERE locale = ?', l).map((r) => [r.id, r.sha]));
    const todo = catalog(l).list.filter((r) => sha.get(r.id) !== r.detail.sha256);
    for (const r of todo) { try { await loadDetail(l, r.id); } catch { left++; if (left > 5) return left; } }
  }
  return left;
}
