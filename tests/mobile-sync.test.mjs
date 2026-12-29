// F19, част 2: синхронизацията на приложението срещу истинския сървър (cms/app.mjs) – без емулатор и без мрежа.
// Телефоните тук са истинската схема и истинските функции на приложението (apps/mobile/src/core), върху node:sqlite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx } from '../cms/test/helpers.mjs';
import { makePhone } from '../apps/mobile/tests/phone.ts';
import * as St from '../apps/mobile/src/core/sync-store.ts';
import * as P from '../apps/mobile/src/core/personal.ts';
import { failed, release } from '../apps/mobile/src/core/sync-engine.ts';
import { recipeMarks } from '../src/lib/cook/session.ts';
import { stepKeys } from '../apps/mobile/src/core/sync-map.ts';

process.env.MAIL_TRANSPORT = 'memory';
process.env.SITE_URL = 'http://localhost:8080';
const IDS = ['supa', 'hlyab', 'banitsa', 'tarator', 'kapama'];
const { ctx, cleanup } = await makeCtx({ recipes: { ...Object.fromEntries(IDS.map((id) => [id, {}])), chernova: { publication: 'draft' } } });
const { createApp } = await import('../cms/app.mjs');
const { memoryOutbox } = await import('../cms/lib/mailer.mjs');
const app = createApp(ctx);
test.after(cleanup);

const V = '/api/account/sync/v1', PW = 'проба-проба-проба-42', ALL = [...St.CATEGORIES];
let ips = 0, people = 0;
const uuid = () => crypto.randomUUID();
async function send(method, url, body, headers = {}) {
  const r = await app.request(url, { method, headers: { 'x-forwarded-for': `198.51.100.${(++ips % 250) + 1}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null; try { data = await r.clone().json(); } catch { /* не е JSON */ }
  return { status: r.status, body: data, after: Number(r.headers.get('retry-after')) || undefined };
}
async function person() {
  const email = `telefon-${++people}@example.invalid`;
  assert.equal((await send('POST', '/api/account/register', { email, password: PW, displayName: 'Пробен Човек', locale: 'bg', acceptTerms: true })).status, 202);
  const token = /#token=([A-Za-z0-9_-]+)/.exec([...memoryOutbox].reverse().find((m) => m.to === email)?.text ?? '')?.[1];
  assert.equal((await send('POST', '/api/account/verify', { token })).status, 200);
  return email;
}
async function device(email) {
  const r = await send('POST', `${V}/devices`, { email, password: PW, name: 'Проба', platform: 'android' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return { token: r.body.token, user: r.body.user.id };
}
/** Телефон, влязъл в профила. net: '' – има връзка; 'off' – няма; 'lost' – заявката стига, отговорът се губи */
async function phone(email, opts = {}) {
  const d = await device(email), p = makePhone([...IDS, 'chernova'], opts);
  p.user = d.user; p.token = d.token; p.net = ''; p.log = [];
  p.call = async (method, path, body) => {
    if (p.net === 'off') throw new TypeError('Network request failed');
    const r = await send(method, V + path, body, { authorization: `Bearer ${p.token}` });
    p.log.push({ method, path, body, status: r.status, results: r.body?.results });
    if (p.net === 'lost') { p.net = ''; throw new TypeError('Network request failed'); }
    return r;
  };
  p.go = () => p.sync(p.user);
  return p;
}
const settle = async (...phones) => { for (let i = 0; i < 3; i++) for (const p of phones) await p.go(); };
/** Едно и също на всички телефони и нищо чакащо */
const equal = (phones, why) => { for (const p of phones) assert.equal(p.pending(), 0, `${why}: чака нещо`); const [a, ...rest] = phones.map((p) => p.see()); for (const x of rest) assert.deepEqual(x, a, why); return a; };

test('гост: личните записи работят и нищо не влиза в опашката', () => {
  const p = makePhone(IDS);
  p.fav('supa'); const c = p.collection('Празници'); p.item(c, 'supa'); p.cook('supa'); p.step('supa', 1); p.buy('supa'); p.write('сол');
  for (const t of ['sync_known', 'sync_mine', 'sync_send', 'sync_left']) assert.equal(p.q.all(`SELECT COUNT(*) AS n FROM ${t}`)[0].n, 0, t);
  assert.equal(p.q.all("SELECT COUNT(*) AS n FROM meta WHERE k LIKE 'profile%'")[0].n, 0);
  assert.equal(P.showsNotes(p.q), false);
});

test('първо обединяване: преглед без запис, после нищо изгубено и нищо двойно', async () => {
  const email = await person(), a = await phone(email), b = await phone(email);
  a.fav('supa'); a.fav('hlyab'); const c = a.collection('Празници'); a.item(c, 'supa'); const k = a.cook('supa'); a.step('supa', 1); a.buy('supa'); a.write('сол');
  await a.join(a.user, ALL);
  b.fav('hlyab'); b.fav('banitsa'); b.cook('hlyab'); b.buy('hlyab', 8); b.step('hlyab', 2);
  const before = b.see(), n = b.log.length;
  b.tx(() => St.saveAccount(b.q, St.newAccount(b.user, 'Проба')));
  const { engine } = await import('../apps/mobile/src/core/sync-engine.ts');
  const remote = await engine(b.deps(), b.user).look(ALL), rows = St.review(b.q, ALL, remote, b.env, Date.now());
  assert.deepEqual(rows.find((r) => r.category === 'favorites'), { category: 'favorites', here: 2, there: 2, same: 1, differ: 0 });
  assert.deepEqual(rows.find((r) => r.category === 'list'), { category: 'list', here: 1, there: 2, same: 0, differ: 0 });
  assert.deepEqual(b.see(), before, 'прегледът не променя нищо тук');
  assert.ok(b.log.slice(n).every((x) => x.method === 'GET'), 'прегледът не праща нищо');
  await b.join(b.user, ALL); await settle(a, b);
  const s = equal([a, b], 'след обединяването');
  assert.deepEqual(s.favorites, ['banitsa', 'hlyab', 'supa']); assert.equal(s.cookings.length, 2); assert.ok(s.cookings.some((x) => x.startsWith(k)));
  assert.deepEqual(s.batches, ['hlyab|8|1', 'supa|4|1']); assert.deepEqual(s.steps, ['hlyab|2|4|', 'supa|1|4|']); assert.equal(s.manual.length, 1);
  await settle(a, b); // още един кръг не прави нищо
  assert.ok(a.log.slice(-2).every((x) => x.method === 'GET') && b.log.slice(-2).every((x) => x.method === 'GET'), 'без промяна не се праща нищо');
});

test('офлайн промени на двете места, изтриване и повторена заявка: общият резултат е един', async () => {
  const email = await person(), a = await phone(email), b = await phone(email);
  a.fav('supa'); const c = a.collection('Празници'); a.item(c, 'supa'); a.item(c, 'hlyab'); const k = a.cook('supa'); a.buy('supa'); const m = a.write('сол');
  await a.join(a.user, ALL); await b.join(b.user, ALL); equal([a, b], 'начало');
  a.net = b.net = 'off';
  a.fav('hlyab'); a.note(k, 'По-малко сол'); a.write('олио'); a.buy('hlyab');
  b.fav('supa'); b.fav('tarator'); b.item(c, 'hlyab'); b.rename(c, 'Коледа'); b.tick(`m:${m}`); b.cook('tarator'); b.step('tarator', 1);
  await assert.rejects(a.go(), TypeError); await assert.rejects(b.go(), TypeError);
  assert.ok(a.pending() && b.pending());
  a.net = 'lost'; await assert.rejects(a.go(), TypeError, 'отговорът се губи');
  const first = a.log.at(-1).body;
  await a.go();
  const same = a.log.filter((x) => x.body && JSON.stringify(x.body) === JSON.stringify(first)); assert.equal(same.length, 2, 'тръгва съвсем същият пакет');
  assert.ok(same[1].results.every((r) => r.repeat), 'същите ключове: профилът не повтаря нищо');
  b.net = ''; await settle(b, a, b);
  const s = equal([a, b], 'след връзката');
  assert.deepEqual(s.favorites, ['hlyab', 'tarator']); assert.deepEqual(s.collections, [`${c}|Коледа`]); assert.deepEqual(s.items, [`${c}|supa`]);
  assert.equal(s.cookings.length, 2); assert.ok(s.cookings.some((x) => x.includes('По-малко сол'))); assert.equal(s.manual.length, 2); assert.deepEqual(s.checked, [`m:${m}`]);
  a.drop(c); a.uncook(k); a.unbuy('supa'); await settle(a, b);
  const z = equal([a, b], 'след изтриване'); assert.deepEqual([z.collections, z.items, z.batches], [[], [], ['hlyab|4|1']]); assert.equal(z.cookings.length, 1); assert.deepEqual(z.cooked, ['tarator']);
});

test('изгубен отговор за списъка: същата операция, без двоен ред', async () => {
  const a = await phone(await person()); await a.join(a.user, ['list']);
  a.buy('supa'); a.write('сол'); a.net = 'lost'; await assert.rejects(a.go(), TypeError);
  a.write('олио'); await a.go();
  const puts = a.log.filter((x) => x.path === '/ops'); assert.equal(puts[0].body.ops[0].key, puts[1].body.ops[0].key); assert.deepEqual(puts[0].body, puts[1].body);
  assert.equal(a.pending(), 0); assert.equal(a.see().manual.length, 2);
  const there = (await a.call('GET', '/changes?kinds=list')).body.changes[0].data; assert.equal(Object.keys(there.extra.m).length, 2); assert.equal(there.entries.length, 1);
});

test('конфликт в бележка: двете версии остават, човекът ги събира; втората не се появява пак', async () => {
  const email = await person(), a = await phone(email), b = await phone(email);
  const k = a.cook('supa'); a.note(k, 'основа'); await a.join(a.user, ALL); await b.join(b.user, ALL);
  a.note(k, 'от първия'); b.note(k, 'от втория', 'друг път с мащерка');
  await a.go(); await b.go(); await a.go();
  for (const p of [a, b]) { const c = Object.values(St.copies(p.q)); assert.equal(c.length, 1); assert.equal(c[0].note, 'от втория'); assert.equal(St.pendingOf(p.q).copies, 1); }
  assert.match(equal([a, b], 'конфликт').cookings[0], /от първия/);
  b.tx(() => assert.equal(P.resolveCopy(b.q, Object.keys(St.copies(b.q))[0], true, b.now()), true));
  assert.equal(St.pendingOf(b.q).copies, 0); await settle(b, a);
  assert.match(equal([a, b], 'събрани').cookings[0], /от първия\n\nот втория\|друг път с мащерка/); assert.deepEqual(St.copies(a.q), {});
  // не се побира: нищо не се губи
  a.note(k, 'я'.repeat(400)); b.note(k, 'ю'.repeat(400)); await a.go(); await b.go();
  b.tx(() => assert.equal(P.resolveCopy(b.q, Object.keys(St.copies(b.q))[0], true, b.now()), false)); assert.equal(St.pendingOf(b.q).copies, 1);
});

test('изтрито другаде: бележка, писана междувременно, остава като отделен текст; готвенето не се връща', async () => {
  const email = await person(), a = await phone(email), b = await phone(email), k = a.cook('supa');
  await a.join(a.user, ALL); await b.join(b.user, ALL);
  a.uncook(k); await a.go(); b.note(k, 'писано без връзка'); await settle(b, a);
  const s = equal([a, b], 'изтрито'); assert.deepEqual([s.cookings, s.cooked], [[], []]);
  assert.equal(Object.values(St.copies(b.q))[0].note, 'писано без връзка');
});

test('дълго отсъствие (410): пълно сравнение маха изтритото и пази чакащото', async () => {
  const email = await person(), a = await phone(email), b = await phone(email);
  a.fav('supa'); a.fav('hlyab'); a.buy('supa'); await a.join(a.user, ALL); await b.join(b.user, ALL);
  a.fav('supa'); await a.go(); b.fav('tarator');
  ctx.db.run('UPDATE sync_state SET floor = seq WHERE user_id = ?', a.user); ctx.db.run('DELETE FROM sync_objects WHERE user_id = ? AND deleted = 1', a.user);
  await settle(b, a); assert.ok(b.log.some((x) => x.status === 410));
  assert.deepEqual(equal([a, b], '410').favorites, ['hlyab', 'tarator']);
});

test('непубликувана рецепта: профилът я отказва, телефонът я пази и не праща безкрайно', async () => {
  const a = await phone(await person()); a.fav('chernova'); a.fav('supa'); assert.equal(await a.join(a.user, ALL).then(() => 'ok'), 'ok');
  assert.deepEqual(a.see().favorites, ['chernova', 'supa']); assert.deepEqual(St.pendingOf(a.q), { waiting: 0, held: 1, copies: 0 });
  const n = a.log.filter((x) => x.path === '/ops').length; await a.go(); assert.equal(a.log.filter((x) => x.path === '/ops').length, n);
  a.leave({ wipe: true, keepLeft: false }); assert.deepEqual(a.see().favorites, ['chernova'], 'никога не е била в профила');
});

test('изход и вход с друг профил: нищо от първия не стига до втория; непратеното чака своя профил', async () => {
  const one = await person(), two = await person(), a = await phone(one), other = await device(two), mine = { token: a.token, user: a.user };
  a.fav('supa'); const k = a.cook('supa'); a.note(k, 'лична бележка'); a.buy('supa'); a.write('сол'); a.step('supa', 1); await a.join(a.user, ALL);
  a.net = 'off'; a.fav('hlyab'); a.write('олио'); a.uncook(k); assert.ok(a.pending());
  a.leave({ wipe: true, keepLeft: true });
  assert.deepEqual(Object.values(a.see()).flat(), [], 'телефонът е празен за следващия');
  assert.ok(St.hasLeft(a.q, mine.user) && !St.hasLeft(a.q, other.user));
  a.net = ''; a.token = other.token; a.user = other.user; a.fav('tarator'); await a.join(a.user, ALL);
  assert.deepEqual(a.see().favorites, ['tarator']);
  const his = (await a.call('GET', '/changes')).body.changes.filter((c) => c.kind !== 'list'); assert.deepEqual(his.map((c) => c.id), ['tarator']);
  a.leave({ wipe: true, keepLeft: false }); a.token = mine.token; a.user = mine.user; await a.join(a.user, ALL);
  const s = a.see(); assert.deepEqual(s.favorites, ['hlyab', 'supa']); assert.equal(s.manual.length, 2); assert.deepEqual(s.cookings, []); assert.equal(St.hasLeft(a.q, a.user), false);
});

test('отменен код: опашката спира, записите остават; след нов вход тръгват', async () => {
  const email = await person(), a = await phone(email); await a.join(a.user, ALL);
  const old = a.token; await send('DELETE', `${V}/devices/current`, undefined, { authorization: `Bearer ${old}` });
  a.fav('supa'); await assert.rejects(a.go(), (e) => e.code === 'auth' && !/mkd_|example/.test(e.message + e.stack));
  assert.deepEqual(a.see().favorites, ['supa']); assert.equal(a.pending(), 1);
  a.token = (await device(email)).token; await a.go(); assert.equal(a.pending(), 0);
  a.user = a.user + 1; await assert.rejects(a.go(), (e) => e.code === 'stopped'); // код на друг профил върху тези данни
});

test('код на друг профил: сървърът отказва и нищо не се смесва', async () => {
  const a = await phone(await person()); await a.join(a.user, ALL); const real = a.token; a.token = (await device(await person())).token; a.fav('supa');
  await assert.rejects(a.go(), (e) => e.code === 'owner'); assert.equal(a.pending(), 1);
  a.token = real; await a.go(); assert.equal(a.pending(), 0);
});

test('изход по средата на заявка: закъснелият отговор не връща нищо', async () => {
  const a = await phone(await person()); a.fav('supa'); await a.join(a.user, ALL); a.fav('hlyab');
  const call = a.call; a.call = async (...x) => { const r = await call(...x); a.leave({ wipe: true, keepLeft: false }); return r; };
  await assert.rejects(a.go(), (e) => e.code === 'stopped'); assert.deepEqual(a.see().favorites, []); assert.equal(St.account(a.q), null);
});

test('повторения: 5 s, 15 s, 1 мин, 5 мин, 15 мин и спиране; Retry-After; „Синхронизирай“ започва отначало', async () => {
  let t = Date.now(); const a = await phone(await person(), { clock: () => t }); await a.join(a.user, ['favorites']);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(() => failed(a.deps())), [5e3, 15e3, 60e3, 300e3, 900e3, null]);
  release(a.deps(), true); assert.equal(St.account(a.q).fail.n, 0); assert.equal(failed(a.deps(), 90), 90e3);
});

test('часовник, избързал с час: промяната му не печели пред по-късната от друг телефон', async () => {
  let off = 3600e3; const email = await person(), a = await phone(email, { clock: () => Date.now() + off }), b = await phone(email);
  await a.join(a.user, ALL); await b.join(b.user, ALL);
  a.buy('supa', 6); await a.go(); await b.go(); await new Promise((r) => setTimeout(r, 15)); b.buy('supa', 8); await b.go(); await a.go();
  assert.deepEqual(equal([a, b], 'часовник').batches, ['supa|8|1']);
});

test('списък от сайта: партиди, купено наполовина и непознатите полета се връщат, както са дошли', async () => {
  const email = await person(), a = await phone(email), t = Date.now() - 5000;
  const line = (n) => [`${n} г кисело мляко`], raw = [{ n: 'кисело мляко', e: 'yoghurt', a: 500, u: 'г' }, { n: 'сол за supa' }], lines = [{ i: 0, a: 500, eu: 'g', s: 1 }, { i: 1 }];
  const items = ['500 г кисело мляко', 'сол за supa'], en = ['500 g yoghurt', 'salt for supa'];
  const e1 = { slug: 'supa', servings: 4, titles: { bg: 'Рецепта supa' }, items, itemsByLang: { bg: items, en }, raw, base: 4, lines, got: { 0: 200 }, at: t };
  const e2 = { ...e1, id: 'supa~2', at: t + 1 }, e3 = { slug: 'hlyab', servings: 2, titles: { bg: 'Старо име' }, items: line(123), itemsByLang: { bg: line(123) }, at: t + 2, checked: [0] };
  const e4 = { slug: 'tarator', id: 'menu:2027-W01:mon', label: { bg: 'Понеделник' }, servings: 4, titles: { bg: 'Рецепта tarator' }, items: ['500 г кисело мляко', 'сол за tarator'], itemsByLang: { bg: ['500 г кисело мляко', 'сол за tarator'] }, at: t + 3 };
  const extra = { v: 1, m: { m1: { t: 'салфетки', d: 1, at: t } }, e: { 'edit-key': { t: 'поправен', at: t } } };
  const put = async (entries, x, base) => (await a.call('POST', '/ops', { owner: a.user, ops: [{ key: uuid(), op: 'put', kind: 'list', id: 'main', base, at: Date.now(), data: { entries, extra: x } }] })).body.results[0];
  const get = async () => (await a.call('GET', '/changes?kinds=list')).body.changes[0];
  assert.equal((await put([e1, e2, e3, e4], extra, 0)).status, 'ok'); const was = await get();
  await a.join(a.user, ['list']);
  assert.deepEqual(a.see().batches, ['hlyab|2|1', 'menu:2027-W01:mon|4|1', 'supa|4|2']); assert.deepEqual(a.see().checked, ['hlyab|0', 'm:m1']);
  assert.deepEqual((await get()).data, was.data, 'само четене: в профила нищо не се е променило');
  a.tick('m:m1'); await a.go(); let now = await get();
  assert.deepEqual(now.data.entries, was.data.entries); assert.deepEqual(now.data.extra.e, was.data.extra.e); assert.equal(now.data.extra.m.m1.d, undefined);
  a.tick('yog|g'); await a.go(); now = await get(); // общият ред: мляко от supa, supa~2 и менюто
  assert.deepEqual(now.data.entries.map((e) => [e.id ?? e.slug, e.checked ?? []]).sort(), [['hlyab', [0]], ['menu:2027-W01:mon', [0]], ['supa', [0]], ['supa~2', [0]]]);
  assert.deepEqual(now.data.entries.find((e) => e.id === 'supa~2').lines, lines); assert.equal(now.data.entries.find((e) => e.slug === 'supa').got, undefined);
  const b = a.batches().find((x) => x.recipeId === 'supa'); a.list(() => a.q.run('UPDATE batch SET body = ? WHERE id = ?', JSON.stringify({ ...b, servings: 8 }), b.id)); await a.go(); now = await get();
  const x = now.data.entries.find((e) => e.slug === 'supa' && !e.id); assert.deepEqual([x.servings, x.raw, x.lines, x.items[0]], [8, undefined, undefined, '1000 г кисело мляко']);
});

test('последна стъпка: отпечатъците са същите като в сайта; другият език и променена рецепта не водят на грешна стъпка', async () => {
  const steps = [{ text: 'Сварете водата.' }, { title: 'Печене', text: 'Печете.', time: 40 }];
  assert.deepEqual(stepKeys(steps.map((s) => ({ ...s, minutes: s.time }))), recipeMarks({ steps }).keys);
  const email = await person(), a = await phone(email), b = await phone(email); await a.join(a.user, ['last']); await b.join(b.user, ['last']);
  a.step('supa', 2, 'en', { ticked: [1, 0], servings: 6 }); await a.go(); await b.go();
  assert.deepEqual(b.see().steps, ['supa|2|6|0,1']); assert.equal(b.q.all('SELECT COUNT(*) AS n FROM timer')[0].n, 0);
  const bg = b.details.get('bg/hlyab'); b.details.set('bg/hlyab', { ...bg, steps: [{ n: 1, text: 'нова' }, ...bg.steps.map((s, i) => ({ ...s, n: i + 2 }))] }); b.details.delete('en/hlyab');
  a.step('hlyab', 1); a.step('tarator', 1); b.details.set('bg/tarator', { ...b.details.get('bg/tarator'), steps: [{ n: 1, text: 'друго' }] }); b.details.delete('en/tarator'); await a.go(); await b.go();
  assert.deepEqual(b.see().steps, ['hlyab|2|4|', 'supa|2|6|0,1'], 'същата стъпка на новото ѝ място; непознатата не се отваря');
  await b.go(); await a.go(); assert.deepEqual(a.see().steps, ['hlyab|1|4|', 'supa|2|6|1,0', 'tarator|1|4|'], 'показването на другия телефон не е промяна');
  a.end('supa'); await a.go();
  b.q.run('INSERT INTO timer (id, body, at) VALUES (?, ?, ?)', 't', JSON.stringify({ id: 't', label: 'x', recipeId: 'supa', durationMs: 1e6, state: 'running', endsAt: Date.now() + 1e6 }), 1); await b.go();
  assert.ok(b.see().steps.some((x) => x.startsWith('supa')), 'докато таймерът върви, готвенето остава'); b.q.run('DELETE FROM timer'); await b.go(); assert.ok(!b.see().steps.some((x) => x.startsWith('supa')));
});

test('категории: добавена – обединява се; махната – остава на телефона; изтритото в профила не се връща', async () => {
  const email = await person(), a = await phone(email), b = await phone(email);
  a.fav('supa'); a.fav('hlyab'); a.cook('supa'); await a.join(a.user, ['favorites']); await b.join(b.user, ALL);
  assert.equal(b.see().cookings.length, 0); b.fav('hlyab'); await b.go();
  await a.join(a.user, ['favorites', 'diary']); await settle(b, a); assert.deepEqual(a.see().favorites, ['supa']); assert.equal(b.see().cookings.length, 1);
  a.fav('tarator'); assert.equal(St.mayLose(a.q, ['diary']), true); await a.go(); assert.equal(St.mayLose(a.q, ['diary']), false);
  await a.join(a.user, ['diary']); assert.deepEqual(a.see().favorites, ['supa', 'tarator']); a.fav('kapama'); assert.equal(a.pending(), 0);
  a.leave({ wipe: true, keepLeft: true }); assert.deepEqual(a.see().favorites, ['kapama', 'supa', 'tarator']); assert.deepEqual(a.see().cookings, []);
});

test('чие остава при разлика: профилът или телефонът; бележката не се губи и в двата случая', async () => {
  for (const prefer of ['profile', 'phone']) {
    const email = await person(), a = await phone(email), b = await phone(email), k = a.cook('supa'); a.note(k, 'от профила'); a.step('supa', 1); a.buy('supa', 4); await a.join(a.user, ALL);
    b.q.run('INSERT INTO cooking (id, recipe, at, body, note) SELECT ?, ?, ?, ?, ?', k, 'supa', 1, a.q.all('SELECT body FROM cooking')[0].body, 'от телефона'); b.q.run('INSERT INTO cooked VALUES (?, 1, 1)', 'supa'); b.step('supa', 2); b.buy('supa', 8);
    const rows = await b.join(b.user, ALL, prefer); assert.deepEqual(rows.filter((r) => r.differ).map((r) => r.category), ['list', 'notes', 'last']);
    await settle(a, b); const s = equal([a, b], prefer), mine = prefer === 'phone';
    assert.deepEqual([s.steps, s.batches], mine ? [['supa|2|4|'], ['supa|8|1']] : [['supa|1|4|'], ['supa|4|1']]);
    const all = s.cookings.join() + JSON.stringify(St.copies(a.q)); if (!mine) assert.ok(all.includes('от профила') && all.includes('от телефона')); else assert.match(s.cookings[0], /от телефона/);
  }
});

test('случайни действия на три телефона с прекъсвания: накрая са еднакви, нищо не е двойно и нищо не чака', async () => {
  let seed = 20261229; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }, pick = (a) => a[rnd(a.length)];
  for (let round = 0; round < 6; round++) {
    let t = Date.now() - 1e6; const email = await person(), ps = []; for (let i = 0; i < 3; i++) ps.push(await phone(email, { clock: () => t }));
    for (const p of ps) { if (rnd(2)) p.fav(pick(IDS)); if (rnd(2)) p.buy(pick(IDS)); if (rnd(2)) p.cook(pick(IDS)); await p.join(p.user, ALL); }
    for (let i = 0; i < 120; i++) {
      t += 1 + rnd(50); const p = pick(ps), id = pick(IDS), cols = p.see().collections.map((c) => c.split('|')[0]), cooks = P.cookings(p.q), rows = p.see().manual.map((m) => m.split('|')[0]);
      switch (rnd(14)) {
        case 0: p.fav(id); break; case 1: p.collection(`К${i}`); break; case 2: if (cols.length) p.item(pick(cols), id); break; case 3: if (cols.length && !rnd(3)) p.drop(pick(cols)); break;
        case 4: p.cook(id); break; case 5: if (cooks.length) { p.note(pick(cooks).id, `б${i}`); } break; case 6: if (cooks.length && !rnd(3)) p.uncook(pick(cooks).id); break;
        case 7: p.buy(id, 1 + rnd(8), 1 + rnd(2)); break; case 8: p.unbuy(id); break; case 9: p.write(`р${i}`); break; case 10: if (rows.length) p.tick(`m:${pick(rows)}`); break;
        case 11: p.tick(pick(['yog|g', `${id}|1`])); break; case 12: p.step(id, rnd(3)); break; default: if (rnd(2)) p.end(id);
      }
      if (!rnd(4)) { p.net = pick(['', '', 'off', 'lost']); await p.go().catch((e) => { if (!(e instanceof TypeError)) throw e; }); p.net = ''; }
    }
    t += 1000; await settle(...ps); const s = equal(ps, `кръг ${round}`);
    assert.equal(new Set(s.batches.map((b) => b.split('|')[0])).size, s.batches.length); assert.equal(new Set(s.cookings.map((c) => c.split('|')[0])).size, s.cookings.length);
    const n = ps.map((p) => p.log.length); await settle(...ps); ps.forEach((p, i) => assert.ok(p.log.slice(n[i]).every((x) => x.method === 'GET'), 'спокоен профил: само четене'));
  }
});
