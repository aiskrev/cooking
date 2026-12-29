// F19: профилът на това устройство – вход, код, кога се синхронизира и какво вижда човекът. Правилата са в src/core/sync-*.ts.
// Кодът за вход е само в защитеното хранилище (Keystore/Keychain): не влиза в базата, в журнал или в съобщение за грешка.
import * as Crypto from 'expo-crypto';
import * as Network from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Locale } from '../core/contract';
import { engine, failed, release, SyncError, type Deps, type Reply } from '../core/sync-engine';
import type { Book } from '../core/sync-map';
import { account, copies, enable, hasLeft, leave, mayLose, newAccount, pendingOf, review, saveAccount, type Account, type Category, type Env, type Pending, type Remote, type Row, type Sql, type Touched } from '../core/sync-store';
import { cachedDetail, request, summary } from './catalog';
import { CONTENT_BASE } from './config';
import { all, db, newId, touch, useLive } from './db';

export const sql: Sql = { all, run: (q, ...a) => db.runSync(q, a) };
/** За разлика от tx() в db.ts грешката стига дотук: състоянието не бива да мине напред, ако записът не е станал. */
const strict = (change: () => void) => db.withTransactionSync(change);

// ---------- код за вход ----------
const KEY = 'profile-code', BOX: SecureStore.SecureStoreOptions = { keychainService: 'modern-kitchen-profile', keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
/** До кода стои номерът на профила: база, пренесена от друг телефон, не може да тръгне с чужд код */
async function readCode(user: number): Promise<string | null> {
  try { const x = JSON.parse((await SecureStore.getItemAsync(KEY, BOX)) ?? 'null') as { u: number; c: string } | null; return x?.u === user && typeof x.c === 'string' ? x.c : null; } catch { return null; }
}
const dropCode = () => SecureStore.deleteItemAsync(KEY, BOX).catch(() => {});

// ---------- състояние за екраните ----------
export type Phase = 'off' | 'choose' | 'idle' | 'busy' | 'done' | 'offline' | 'wait' | 'signin' | 'limit' | 'invalid' | 'storage' | 'missing' | 'error';
export interface Profile { account: Account | null; phase: Phase; pending: Pending }
let phase: Phase = 'idle';
const say = (p: Phase) => { phase = p; touch('profile'); };
export function profile(): Profile {
  const a = account(sql);
  return { account: a, phase: !a ? 'off' : !a.ok ? (phase === 'signin' ? 'signin' : 'choose') : phase, pending: pendingOf(sql) };
}
export const useProfile = (): Profile => useLive(['profile', 'library', 'shopping', 'session'], profile);
export const useCopies = () => useLive(['profile', 'library'], () => copies(sql));

// ---------- мрежа ----------
const V = '/api/account/sync/v1';
async function call(code: string | null, locale: Locale, method: string, path: string, body?: unknown, timeout = 30_000): Promise<Reply> {
  const r = await request(`${CONTENT_BASE}${V}${path}`, {
    method, cache: 'no-store', credentials: 'omit', ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    headers: { 'X-Site-Language': locale, ...(code ? { Authorization: `Bearer ${code}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
  }, timeout);
  return { status: r.status, body: await r.json().catch(() => null), after: Number(r.headers.get('Retry-After')) || 0 };
}
export const bookOf = (id: string): Book => {
  const bg = summary('bg', id), en = summary('en', id);
  return { titles: { ...(bg ? { bg: bg.title } : {}), ...(en ? { en: en.title } : {}) }, bg: cachedDetail('bg', id) ?? undefined, en: cachedDetail('en', id) ?? undefined, sha: { bg: bg?.detail.sha256, en: en?.detail.sha256 } };
};
/** Готвенето на екрана: полученото от друго устройство не мести стъпката под ръцете на човека */
let cooking: string | null = null;
export const setCooking = (id: string | null) => { cooking = id; };
const env: Env = { book: bookOf, newId, open: (id) => id === cooking };
const show = (t: Touched) => { const topics = (['library', 'session', 'shopping'] as const).filter((k) => t[k]); if (topics.length) touch(...topics); };
const deps = (code: string): Deps => ({ q: sql, tx: strict, env, now: Date.now, key: () => Crypto.randomUUID(), call: (m, p, b) => call(code, 'bg', m, p, b), touched: show });

// ---------- кога ----------
let timer: ReturnType<typeof setTimeout> | undefined, current: Promise<void> | null = null, again = false;
const plan = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => { void sync(); }, ms); };
const full = (e: unknown) => /disk is full|disk I\/O|Error code (13|10)\b/i.test(String(e));
const noNet = (e: unknown) => e instanceof TypeError || (e as Error)?.name === 'AbortError' || /network|fetch|connect|timeout/i.test((e as Error)?.message ?? '');
async function once(): Promise<void> {
  const a = account(sql);
  if (!a?.ok) return;
  const code = await readCode(a.u);
  if (!code) return say('signin');
  say('busy');
  try { say((await engine(deps(code), a.u).once()) ?? 'done'); } catch (e) {
    const s = e instanceof SyncError ? e : null;
    if (s?.code === 'stopped') return say('idle');
    if (s?.code === 'auth' || s?.code === 'owner') { if ((await readCode(a.u)) === code) await dropCode(); return say('signin'); }
    if (s?.code === 'missing') return say('missing');
    if (s?.code === 'refused') return say('error');
    if (full(e)) return say('storage');
    if (!s && !noNet(e)) return say('error');
    const wait = failed({ q: sql, tx: strict, now: Date.now }, s?.after);
    say(s ? 'wait' : 'offline');
    if (wait !== null) plan(wait);
  }
}
/** Една синхронизация наведнъж; поискана по време на друга – след нея */
function sync(): Promise<void> {
  if (current) { again = true; return current; }
  clearTimeout(timer);
  return (current = once().catch(() => say('error')).finally(() => { current = null; if (again) { again = false; plan(300); } }));
}
/** След промяна тук. Докато се чака връзка, промяната само се брои. */
export function soon(): void {
  const a = account(sql);
  if (!a?.ok || phase === 'signin') return;
  if (current) again = true; else if (!a.fail.n) plan(1200);
}
/** Натискане на „Синхронизирай“: опитите започват отначало и отказаното се опитва пак */
export function syncNow(): Promise<void> { release({ q: sql, tx: strict }, true); return sync(); }
/** Отваряне на приложението или върната връзка. Без профил не прави нищо – дори не поглежда в защитеното хранилище. */
export function wake(force = false): void {
  const a = account(sql);
  if (!a?.ok || phase === 'signin') return;
  if (force || a.fail.n || Date.now() - a.done > 60_000 || pendingOf(sql).waiting) { release({ q: sql, tx: strict }, false); void sync(); }
}
/** Приложението отива на заден план: чакащото тръгва веднага, вместо след секунда */
export const rest = (): void => { const a = account(sql); if (a?.ok && phase !== 'signin' && !a.fail.n && pendingOf(sql).waiting) void sync(); };
export function watch(): () => void {
  let on = true;
  const sub = Network.addNetworkStateListener((s) => { const now = s.isConnected !== false && s.isInternetReachable !== false; if (now && !on) wake(true); on = now; });
  return () => sub.remove();
}

// ---------- вход ----------
export type LoginFail = 'login' | 'suspended' | 'devices' | 'rate' | 'missing' | 'offline' | 'server' | 'store';
/** Паролата минава само оттук към сайта и не се пази. Връща null при успех; moved – данните на предишния профил са отделени. */
export async function login(email: string, password: string, locale: Locale): Promise<{ fail?: LoginFail; moved?: boolean }> {
  let r: Reply;
  try { r = await call(null, locale, 'POST', '/devices', { email: email.trim(), password, name: Platform.OS === 'ios' ? 'iPhone' : locale === 'bg' ? 'Телефон с Android' : 'Android phone', platform: Platform.OS === 'ios' ? 'ios' : 'android' }); } catch { return { fail: 'offline' }; }
  const code = r.body?.token, user = r.body?.user?.id;
  if (r.status !== 201 || typeof code !== 'string' || !Number.isInteger(user)) return { fail: r.status === 401 ? 'login' : r.status === 403 ? 'suspended' : r.status === 409 ? 'devices' : r.status === 429 ? 'rate' : r.status === 404 || r.status === 405 ? 'missing' : 'server' };
  try { await SecureStore.setItemAsync(KEY, JSON.stringify({ u: user, c: code }), BOX); } catch {
    await call(code, locale, 'DELETE', '/devices/current').catch(() => {}); // без защитено място кодът не остава никъде
    return { fail: 'store' };
  }
  const was = account(sql), name = typeof r.body.user.displayName === 'string' ? r.body.user.displayName : '';
  const moved = !!was?.ok && was.u !== user;
  strict(() => {
    if (moved) leave(sql, { wipe: true, keepLeft: true }, env, Date.now()); // влязъл е друг: записите на предишния излизат от телефона
    saveAccount(sql, was?.u === user ? { ...was!, name, fail: { n: 0, next: 0 } } : newAccount(user, name));
  });
  if (moved) touch('library', 'session', 'shopping');
  say('idle');
  if (account(sql)?.ok) void sync();
  return { moved };
}

// ---------- избор, преглед, обединяване ----------
export interface Review { on: Category[]; remote: Remote; rows: Row[]; left: boolean }
export type ReviewFail = 'signin' | 'offline' | 'missing' | 'server' | 'pending';
/** Само чете. Махната категория с непратени промени първо се изпраща. */
export async function look(on: Category[]): Promise<Review | ReviewFail> {
  const a = account(sql), code = a && (await readCode(a.u));
  if (!a || !code) { say('signin'); return 'signin'; }
  try {
    if (mayLose(sql, on)) { await syncNow(); if (mayLose(sql, on)) return 'pending'; }
    const remote = await engine(deps(code), a.u).look(on);
    return { on, remote, rows: review(sql, on, remote, env, Date.now()), left: hasLeft(sql, a.u) };
  } catch (e) {
    const c = e instanceof SyncError ? e.code : '';
    if (c === 'auth' || c === 'owner') { await dropCode(); say('signin'); return 'signin'; }
    return c === 'missing' ? 'missing' : c ? 'server' : 'offline';
  }
}
/** Обединяване след прегледа: в една транзакция, после първото изпращане */
export async function join(r: Review, prefer: 'profile' | 'phone'): Promise<boolean> {
  if (current) await current; // за да не се застъпи с тръгнала синхронизация
  let t: Touched | undefined;
  try { strict(() => { t = enable(sql, r.on, r.remote, prefer, env, Date.now()); }); } catch (e) { say(full(e) ? 'storage' : 'error'); return false; }
  show(t!); say('idle');
  await syncNow();
  return true;
}

// ---------- изход ----------
/** keep – непратеното чака скрито следващия вход със същия профил; records – записите остават и на телефона. Връща дали сайтът е научил за изхода. */
export async function logout(o: { keep: boolean; records: boolean }): Promise<boolean> {
  const a = account(sql), code = a && (await readCode(a.u));
  clearTimeout(timer); again = false;
  strict(() => { leave(sql, { wipe: !o.records, keepLeft: o.keep }, env, Date.now()); });
  await dropCode();
  touch('library', 'session', 'shopping'); say('idle');
  if (!code) return true; // кодът вече е бил отменен
  try { const r = await call(code, 'bg', 'DELETE', '/devices/current', undefined, 8000); return r.status === 200 || r.status === 401; } catch { return false; }
}
/** „Изтрий личните данни“ вече е изчистил базата: остава кодът */
export async function forget(): Promise<void> {
  clearTimeout(timer); again = false;
  const code = await SecureStore.getItemAsync(KEY, BOX).then((x) => (x ? (JSON.parse(x) as { c: string }).c : null)).catch(() => null);
  await dropCode(); say('idle');
  if (code) await call(code, 'bg', 'DELETE', '/devices/current', undefined, 8000).catch(() => {});
}
/** Код без профил остава след преинсталиране (iOS пази Keychain): маха се при отваряне на екрана за вход */
export const tidyCode = async (): Promise<void> => { if (!account(sql)) await dropCode(); };
