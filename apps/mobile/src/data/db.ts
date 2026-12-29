// Локалната база. Екраните четат синхронно и се обновяват, когато се промени темата, от която зависят.
import { openDatabaseSync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { MIGRATIONS } from '../core/schema';

/** Отваря се в migrate(): грешка тук се показва на човека (app/_layout.tsx), вместо приложението да спре на празен екран. */
export let db: SQLiteDatabase;

export function migrate(): void {
  // При повторен опит връзката към повредения файл се затваря; самият файл никога не се трие.
  if (db) { try { db.closeSync(); } catch { /* вече е затворена */ } }
  db = openDatabaseSync('cooking.db', { useNewConnection: true });
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const at = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;
  for (let v = at; v < MIGRATIONS.length; v++) db.withTransactionSync(() => { db.execSync(MIGRATIONS[v]); db.execSync(`PRAGMA user_version = ${v + 1}`); });
}

export type Topic = 'catalog' | 'settings' | 'library' | 'shopping' | 'session' | 'timers' | 'offline' | 'sync' | 'profile';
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
