// F19: разговорът с профила – пращане, изтегляне, списък, повторения. Без React Native: мрежата, часовникът и базата идват отвън.
// Ред: чакащото → списъкът → изтеглянето. Пакетът и списъкът на път се записват, преди да тръгнат; без отговор тръгва същото със същия ключ.
import { emptyExtra, type Extra, type Entry } from '../shared/list-merge.ts';
import { absorb, emptyState, finishFull, keyOf, kindsOf, nextBatch, settle, waitFor, type Change, type Result, type State } from '../shared/sync-core.ts';
import { baseOf } from '../shared/list-merge.ts';
import { account, apply, FOREVER, loadList, loadState, noList, receiveList, saveAccount, saveList, saveState, type Account, type Category, type Env, type Remote, type Sql, type Touched } from './sync-store.ts';
import { listDirty, type RemoteList } from './sync-map.ts';

export interface Reply { status: number; body: any; after?: number } // after – секунди от Retry-After
export interface Deps {
  q: Sql; tx: (change: () => void) => void; env: Env; now: () => number; key: () => string;
  /** Път след /api/account/sync/v1. Хвърля само когато няма отговор. */
  call: (method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown) => Promise<Reply>;
  /** За обновяване на екраните */
  touched: (t: Touched) => void;
}
/** code е за програмата; текстът от сървъра не се пренася, за да не стигне нещо лично до съобщение или журнал */
export class SyncError extends Error { code: 'auth' | 'owner' | 'rate' | 'server' | 'refused' | 'stopped' | 'missing'; after: number; constructor(code: SyncError['code'], after = 0) { super(`sync:${code}`); this.code = code; this.after = after; } }
export type Problem = 'limit' | 'invalid';

export function failOf(r: Reply): SyncError {
  if (r.status === 401) return new SyncError('auth');
  if (r.status === 409 && r.body?.code === 'owner') return new SyncError('owner');
  if (r.status === 429) return new SyncError('rate', r.after ?? 0);
  if (r.status === 404) return new SyncError('missing');
  return new SyncError(r.status >= 500 || r.status === 408 ? 'server' : 'refused');
}
const listOf = (c: { ver: number; data?: { entries?: Entry[]; extra?: Extra } }): RemoteList => ({ ver: c.ver, entries: c.data?.entries ?? [], extra: { ...emptyExtra(), ...c.data?.extra } });

export function engine(d: Deps, user: number) {
  /** Човекът не е излязъл, докато чакахме отговора */
  const live = (): Account => { const a = account(d.q); if (!a?.ok || a.u !== user) throw new SyncError('stopped'); return a; };
  const kindsFor = (on: readonly Category[]) => [...kindsOf(on), ...(on.includes('list') ? ['list'] : [])].join();
  async function ask(method: 'GET' | 'POST', path: string, body?: unknown) {
    const r = await d.call(method, path, body);
    if (r.status !== 200 || !r.body?.ok) throw r.status === 200 ? new SyncError('server') : Object.assign(failOf(r), { reply: r });
    if (r.body.user !== user) throw new SyncError('owner');
    return r.body;
  }
  /** Таблиците и състоянието се сменят заедно: четене, сметка и запис са в една транзакция без изчакване */
  function commit(fn: (s: State) => State, list?: RemoteList | null): void {
    let t: Touched | undefined;
    d.tx(() => {
      const a = live(), was = loadState(d.q, a), s = fn(was), now = d.now();
      t = apply(d.q, a.on, was, s, d.env, now);
      saveState(d.q, a, was, s);
      if (list && a.on.includes('list')) t.shopping = receiveList(d.q, list, d.env, now);
      // профилът няма списък (нов или възстановен от старо копие): този тук остава и се праща целият
      if (list === null && a.on.includes('list')) { const l = loadList(d.q); if (l.ver) saveList(d.q, { ...l, base: {}, seen: emptyExtra(), ver: 0 }); }
    });
    if (t) d.touched(t);
  }

  async function push(): Promise<Problem | undefined> {
    let problem: Problem | undefined;
    for (let i = 0; i < 60; i++) {
      let send: State['send'] = [];
      d.tx(() => { const a = live(), was = loadState(d.q, a), s = nextBatch(was, d.key, d.now()); saveState(d.q, a, was, s); send = s.send; });
      if (!send.length) return problem;
      const r = await ask('POST', '/ops', { owner: user, ops: send });
      // Рецепта, която вече не е публикувана: профилът я отказва, но от телефона не изчезва – остава само тук (FOREVER в sync-store.ts)
      const results = (r.results as Result[]).map((x) => (x.status === 'invalid' && x.code === 'recipe' ? { ...x, code: 'local' } : x));
      if (results.some((x) => x.status === 'limit')) problem = 'limit'; else if (results.some((x) => x.status === 'invalid' && x.code !== 'local')) problem ??= 'invalid';
      commit((s) => ({ ...settle(s, results, d.now()).state, skew: r.now - d.now() }));
      if (results.some((x) => x.status === 'retry')) throw new SyncError('rate');
    }
    return problem;
  }

  async function pushList(): Promise<Problem | undefined> {
    for (let i = 0; i < 5; i++) {
      let send = null as ReturnType<typeof loadList>['send'];
      let held = false;
      d.tx(() => {
        const a = live(); if (!a.on.includes('list')) return;
        const l = loadList(d.q); if (!listDirty(l)) return;
        if (!l.send && l.hold && d.now() - l.hold < 3600e3) { held = true; return; }
        send = l.send ?? { key: d.key(), at: Math.round(d.now() + a.skew), base: l.ver, entries: l.entries, extra: l.extra };
        if (!l.send) saveList(d.q, { ...l, send });
      });
      if (!send) return held ? 'limit' : undefined;
      const sent = send, r = await ask('POST', '/ops', { owner: user, ops: [{ key: sent.key, op: 'put', kind: 'list', id: 'main', base: sent.base, at: sent.at, data: { entries: sent.entries, extra: sent.extra } }] });
      const x = r.results[0] as Result;
      if (x.status === 'retry') throw new SyncError('rate');
      const free = () => saveList(d.q, { ...loadList(d.q), send: null });
      if (x.status === 'ok' || x.status === 'same') { d.tx(() => { live(); saveList(d.q, { ...loadList(d.q), send: null, base: baseOf(sent.entries), seen: sent.extra, ver: x.ver ?? sent.base }); }); continue; }
      if (x.status === 'conflict' && x.current) {
        const there = listOf(x.current as Parameters<typeof listOf>[0]);
        let shopping = false;
        d.tx(() => { live(); free(); shopping = receiveList(d.q, there, d.env, d.now()); });
        d.touched({ library: false, session: false, shopping });
        continue;
      }
      d.tx(() => { live(); saveList(d.q, { ...loadList(d.q), send: null, hold: x.status === 'limit' ? d.now() : FOREVER }); });
      return x.status === 'limit' ? 'limit' : 'invalid';
    }
    return undefined; // друг човек от същия профил пише в момента: остава за следващия път
  }

  /** Всички страници. При изтекъл курсор – наново, с пълно сравнение; чакащото тук не се пипа. */
  async function pages(on: readonly Category[], start: string, each: (p: any, changes: Change[], list: RemoteList | undefined, full: boolean, seen: Set<string>) => void): Promise<void> {
    const kinds = kindsFor(on), seen = new Set<string>();
    if (!kinds) return;
    let cursor = start, full = !cursor;
    for (let i = 0; i < 200; i++) {
      let p: any;
      try { p = await ask('GET', `/changes?kinds=${kinds}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`); } catch (e) {
        const r = (e as { reply?: Reply }).reply;
        if (r && cursor && (r.status === 410 || (r.status === 400 && r.body?.code === 'cursor'))) { cursor = ''; full = true; seen.clear(); continue; }
        throw e;
      }
      const list = (p.changes as Change[]).filter((c) => (c.kind as string) === 'list' && !c.deleted).at(-1), rest = (p.changes as Change[]).filter((c) => (c.kind as string) !== 'list');
      for (const c of p.changes as Change[]) if (c.deleted) seen.delete(keyOf(c.kind, c.id)); else seen.add(keyOf(c.kind, c.id));
      cursor = p.cursor;
      each(p, rest, list && listOf(list), full, seen);
      if (!p.more) return;
    }
    throw new SyncError('server');
  }
  const pull = (a: Account) => pages(a.on, a.cursor, (p, changes, list, full, seen) => commit((s) => {
    const next = absorb(s, changes);
    return p.more ? next : { ...(full ? finishFull(next, seen) : next), cursor: p.cursor, seq: p.seq, skew: s.send.length ? s.skew : p.now - d.now() };
  }, list ?? (full && !p.more && !seen.has('list/main') ? null : undefined)));

  return {
    /** Само чете: целият профил за избраните категории. Нищо не се записва. */
    async look(on: readonly Category[]): Promise<Remote> {
      let state = emptyState(), list = noList();
      await pages(on, '', (p, changes, l, _full, seen) => {
        state = { ...absorb(state, changes), cursor: p.cursor, seq: p.seq, skew: p.now - d.now() };
        if (!p.more) state = finishFull(state, seen);
        if (l) list = l;
      });
      return { state, list };
    },
    /** Една пълна синхронизация */
    async once(): Promise<Problem | undefined> {
      let problem = await push();
      problem = (await pushList()) ?? problem;
      await pull(live());
      problem = (await pushList()) ?? problem; // сляното с полученото
      d.tx(() => saveAccount(d.q, { ...live(), done: d.now(), fail: { n: 0, next: 0 } }));
      return problem;
    },
  };
}

/** След провал: кога да се опита пак; null – до връщане на връзката, ново отваряне или натискане. Retry-After има предимство. */
export function failed(d: Pick<Deps, 'q' | 'tx' | 'now'>, after = 0): number | null {
  let wait: number | null = null;
  d.tx(() => {
    const a = account(d.q); if (!a?.ok) return;
    const n = Math.min(99, a.fail.n + 1);
    wait = waitFor(n); if (wait !== null) wait = Math.max(wait, after * 1000);
    saveAccount(d.q, { ...a, fail: { n, next: wait === null ? 0 : d.now() + wait } });
  });
  return wait;
}
/** „Синхронизирай“, върната връзка или ново отваряне: опитите започват отначало, отказаното се опитва пак */
export function release(d: Pick<Deps, 'q' | 'tx'>, held: boolean): void {
  d.tx(() => {
    const a = account(d.q); if (!a?.ok) return;
    if (a.fail.n) saveAccount(d.q, { ...a, fail: { n: 0, next: 0 } });
    if (!held) return;
    d.q.run('UPDATE sync_mine SET hold = NULL');
    const l = loadList(d.q); if (l.hold) saveList(d.q, { ...l, hold: undefined });
  });
}
