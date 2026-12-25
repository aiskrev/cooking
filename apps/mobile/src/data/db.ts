// Локалната база. Екраните четат синхронно и се обновяват, когато се промени темата, от която зависят.
import { openDatabaseSync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

/** Отваря се в migrate(): грешка тук се показва на човека (app/_layout.tsx), вместо приложението да спре на празен екран. */
export let db: SQLiteDatabase;

const MIGRATIONS: string[] = [
  `CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;
   CREATE TABLE recipe (locale TEXT NOT NULL, id TEXT NOT NULL, pos INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY (locale, id));
   CREATE TABLE detail (locale TEXT NOT NULL, id TEXT NOT NULL, sha TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (locale, id));
   CREATE VIRTUAL TABLE search USING fts5(locale UNINDEXED, id UNINDEXED, title, rest, extra, tokenize = "unicode61 remove_diacritics 0");
   CREATE TABLE favorite (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
   CREATE TABLE cooked (id TEXT PRIMARY KEY, at INTEGER NOT NULL, times INTEGER NOT NULL);
   CREATE TABLE viewed (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
   CREATE TABLE collection (id TEXT PRIMARY KEY, name TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE collection_item (collection TEXT NOT NULL REFERENCES collection(id) ON DELETE CASCADE, id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (collection, id));
   CREATE TABLE batch (id TEXT PRIMARY KEY, recipe TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE manual (id TEXT PRIMARY KEY, text TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE edit (k TEXT PRIMARY KEY, body TEXT NOT NULL);
   CREATE TABLE checked (k TEXT PRIMARY KEY);
   CREATE TABLE session (recipe TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE timer (id TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE offline (id TEXT PRIMARY KEY, files TEXT NOT NULL, bytes INTEGER NOT NULL, at INTEGER NOT NULL);`,
];

export function migrate(): void {
  // При повторен опит връзката към повредения файл се затваря; самият файл никога не се трие.
  if (db) { try { db.closeSync(); } catch { /* вече е затворена */ } }
  db = openDatabaseSync('cooking.db', { useNewConnection: true });
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const at = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;
  for (let v = at; v < MIGRATIONS.length; v++) db.withTransactionSync(() => { db.execSync(MIGRATIONS[v]); db.execSync(`PRAGMA user_version = ${v + 1}`); });
}

export type Topic = 'catalog' | 'settings' | 'library' | 'shopping' | 'session' | 'timers' | 'offline' | 'sync';
const versions = new Map<Topic, number>();
const listeners = new Set<() => void>();
export function touch(...topics: Topic[]): void {
  for (const t of topics) versions.set(t, (versions.get(t) ?? 0) + 1);
  for (const l of [...listeners]) l();
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Резултатът от read(); смята се наново при промяна на темите или на deps. */
export function useLive<T>(topics: readonly Topic[], read: () => T, deps: readonly unknown[] = []): T {
  const snap = useCallback(() => topics.map((t) => versions.get(t) ?? 0).join('.'), [topics.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const version = useSyncExternalStore(subscribe, snap);
  return useMemo(read, [version, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Пълен диск не спира приложението: записът се пропуска, а човекът вижда защо. Вътре в транзакция грешката се хвърля, за да се върне всичко. */
let full: (() => void) | undefined;
export const onFull = (f: () => void) => { full = f; };
const noSpace = (e: unknown) => /disk is full|disk I\/O|Error code (13|10)\b/i.test(String(e));
export const run = (sql: string, ...args: SQLiteBindValue[]) => { try { db.runSync(sql, args); } catch (e) { if (!noSpace(e) || db.isInTransactionSync()) throw e; full?.(); } };
export const tx = (change: () => void) => { try { db.withTransactionSync(change); } catch (e) { if (!noSpace(e)) throw e; full?.(); } };
export const all = <T>(sql: string, ...args: SQLiteBindValue[]): T[] => db.getAllSync<T>(sql, args);
export const one = <T>(sql: string, ...args: SQLiteBindValue[]): T | null => db.getFirstSync<T>(sql, args);
export const getMeta = (k: string): string | null => one<{ v: string }>('SELECT v FROM meta WHERE k = ?', k)?.v ?? null;
export const setMeta = (k: string, v: string | null) => (v === null ? run('DELETE FROM meta WHERE k = ?', k) : run('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, v));
let seq = 0;
export const newId = (): string => `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
