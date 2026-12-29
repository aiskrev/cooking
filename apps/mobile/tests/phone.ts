// Телефон за тестовете: истинската схема, истинските функции за личните записи и истинската синхронизация, без React Native.
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import type { Detail, Locale } from '../src/core/contract.ts';
import * as P from '../src/core/personal.ts';
import { MIGRATIONS } from '../src/core/schema.ts';
import type { Batch } from '../src/core/shopping.ts';
import { engine, type Deps } from '../src/core/sync-engine.ts';
import type { Book, Cook } from '../src/core/sync-map.ts';
import * as St from '../src/core/sync-store.ts';

export function openDb(steps = MIGRATIONS.length) {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  for (let v = 0; v < steps; v++) { raw.exec(MIGRATIONS[v]); raw.exec(`PRAGMA user_version = ${v + 1}`); }
  const q: St.Sql = { all: <T>(sql: string, ...a: any[]) => raw.prepare(sql).all(...a).map((r) => ({ ...r })) as T[], run: (sql, ...a) => raw.prepare(sql).run(...a) };
  const tx = (f: () => void) => { raw.exec('BEGIN'); try { f(); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; } };
  return { raw, q, tx };
}
/** Рецепта с n стъпки; съставката е обща, за да има обединен ред в списъка */
export const detail = (id: string, locale: Locale = 'bg', steps = 3, servings = 4): Detail => ({
  schemaVersion: 1, id, locale, url: '', title: `${locale === 'bg' ? 'Рецепта' : 'Recipe'} ${id}`, description: '', collection: 'traditional', category: '', method: [], time: { prep: 1, cook: 1, rest: 0 }, servings,
  ingredients: [{ items: [{ a: 500, u: locale === 'bg' ? 'г' : 'g', n: locale === 'bg' ? 'кисело мляко' : 'yoghurt', s: true, k: 'yog' }, { n: locale === 'bg' ? `сол за ${id}` : `salt for ${id}`, s: false }] }],
  steps: Array.from({ length: steps }, (_, i) => ({ n: i + 1, text: `${locale} ${id} ${i + 1}`, ...(i === 1 ? { minutes: 5, title: 'Варене' } : {}) })), photos: [], mise: [], tips: [], mistakes: [], substitutions: [], allergens: [], possibleAllergens: [], notice: {}, notes: [], related: [] }) as unknown as Detail;

export function makePhone(ids: readonly string[], opts: { clock?: () => number; call?: Deps['call'] } = {}) {
  const { raw, q, tx } = openDb(), now = opts.clock ?? (() => Date.now());
  const details = new Map<string, Detail>(ids.flatMap((id) => (['bg', 'en'] as const).map((l) => [`${l}/${id}`, detail(id, l)] as const)));
  const book = (id: string): Book => { const bg = details.get(`bg/${id}`), en = details.get(`en/${id}`); return { titles: { ...(bg ? { bg: bg.title } : {}), ...(en ? { en: en.title } : {}) }, bg, en, sha: { bg: 'x', en: 'x' } }; };
  const env: St.Env = { book, newId: randomUUID, open: () => false };
  const p = {
    raw, q, tx, now, details, env, touched: [] as St.Touched[], call: opts.call as Deps['call'],
    deps(): Deps { return { q, tx, env, now, key: randomUUID, call: (...a) => p.call(...a), touched: (t) => p.touched.push(t) }; },
    sync: (user: number) => engine(p.deps(), user).once(),
    async join(user: number, on: St.Category[], prefer: 'profile' | 'phone' = 'profile', name = 'Проба') {
      tx(() => { if (St.account(q)?.u !== user) St.saveAccount(q, St.newAccount(user, name)); });
      const remote = await engine(p.deps(), user).look(on), rows = St.review(q, on, remote, env, now());
      tx(() => { St.enable(q, on, remote, prefer, env, now()); });
      await p.sync(user);
      return rows;
    },
    leave: (o: { wipe: boolean; keepLeft: boolean }) => tx(() => { St.leave(q, o, env, now()); }),
    fav: (id: string) => tx(() => { P.toggleFavorite(q, id, now()); }),
    collection(name: string) { const id = randomUUID(); tx(() => P.saveCollection(q, id, name, now())); return id; },
    rename: (id: string, name: string) => tx(() => P.saveCollection(q, id, name, now())),
    drop: (id: string) => tx(() => P.deleteCollection(q, id, now())),
    item: (c: string, id: string) => tx(() => P.toggleInCollection(q, c, id, now())),
    cook(recipe: string) { const id = randomUUID(); tx(() => P.addCooking(q, id, recipe, book(recipe).titles, 4, now())); return id; },
    note: (id: string, note: string, changes = '') => tx(() => P.saveNote(q, id, note, changes, now())),
    uncook: (id: string) => tx(() => P.deleteCooking(q, id, now())),
    step(id: string, step: number, locale: Locale = 'bg', over: Partial<Cook> = {}) { const d = details.get(`${locale}/${id}`)!; tx(() => P.saveSession(q, { recipeId: id, locale, sha: 'x', servings: 4, step, ticked: [], done: [], detail: d, startedAt: 5, ...over }, () => book(id), now())); },
    end: (id: string) => tx(() => P.endSession(q, id, now())),
    // ---------- списък: същите таблици като в library.ts ----------
    list(change: () => void) { tx(() => { change(); St.trackList(q, now()); }); },
    buy(id: string, servings = 4, portions = 1) {
      const b = book(id), have = p.batches().find((x) => x.recipeId === id && !x.entry);
      const x: Batch = { id: have?.id ?? randomUUID(), recipeId: id, servings, base: 4, portions, titles: b.titles, lines: { bg: b.bg!.ingredients.flatMap((g) => g.items), en: b.en!.ingredients.flatMap((g) => g.items) } };
      p.list(() => { q.run('INSERT OR REPLACE INTO batch (id, recipe, body, at) VALUES (?, ?, ?, ?)', x.id, id, JSON.stringify(x), now()); });
    },
    unbuy: (id: string) => p.list(() => { q.run('DELETE FROM batch WHERE recipe = ?', id); }),
    write(text: string) { const id = randomUUID(); p.list(() => { q.run('INSERT INTO manual (id, text, at) VALUES (?, ?, ?)', id, text, now()); }); return id; },
    tick: (k: string) => p.list(() => { if (q.all('SELECT 1 AS x FROM checked WHERE k = ?', k).length) q.run('DELETE FROM checked WHERE k = ?', k); else q.run('INSERT INTO checked (k) VALUES (?)', k); }),
    batches: () => q.all<{ body: string }>('SELECT body FROM batch ORDER BY at, rowid').map((r) => JSON.parse(r.body) as Batch),
    // ---------- какво вижда човекът ----------
    see() {
      const col = (sql: string) => q.all<Record<string, unknown>>(sql).map((r) => Object.values(r).join('|'));
      return {
        favorites: col('SELECT id FROM favorite ORDER BY id'), collections: col('SELECT id, name FROM collection ORDER BY id'), items: col('SELECT collection, id FROM collection_item ORDER BY collection, id'),
        cookings: P.cookings(q).map((c) => `${c.id}|${c.recipe}|${c.date}|${c.note}|${c.changes}`).sort(), cooked: col('SELECT id FROM cooked ORDER BY id'),
        steps: q.all<{ recipe: string; body: string }>('SELECT recipe, body FROM session ORDER BY recipe').map((r) => { const s = JSON.parse(r.body) as Cook; return `${r.recipe}|${s.step}|${s.servings}|${s.ticked}`; }),
        batches: p.batches().map((b) => `${b.entry ?? b.recipeId}|${b.servings}|${b.portions}`).sort(), manual: col('SELECT id, text FROM manual ORDER BY id'), checked: col('SELECT k FROM checked ORDER BY k'),
      };
    },
    pending: () => St.pendingOf(q).waiting,
  };
  return p;
}
export type Phone = ReturnType<typeof makePhone>;
