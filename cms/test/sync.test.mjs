// F19: частният протокол за синхронизация – версии, повторения, конфликти, изтрито, дълго отсъствие, устройства с отменяем код,
// граница между профилите на всеки адрес, износ и изтриване, миграция върху база с данни и работа на стария код след нея.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { makeCtx } from './helpers.mjs';

process.env.MAIL_TRANSPORT = 'memory';
process.env.SITE_URL = 'http://localhost:8080';
const { ctx, cleanup } = await makeCtx({ recipes: { 'testova-supa': {}, 'testov-hlyab': {}, 'chernova': { publication: 'draft' } } });
const { createApp } = await import('../app.mjs');
const { memoryOutbox } = await import('../lib/mailer.mjs');
const { openDb, migrate } = await import('../lib/db.mjs');
const { purgeMembers, setUserRoleStatus } = await import('../lib/members.mjs');
const { createBackup, restoreDatabase } = await import('../lib/backup.mjs');
const { DEVICE } = await import('../lib/devices.mjs');
const { KINDS, SYNC } = await import('../lib/sync.mjs');
const app = createApp(ctx);
test.after(cleanup);

const jpeg = await sharp({ create: { width: 60, height: 40, channels: 3, background: '#b45' } }).jpeg().toBuffer();
const V = '/api/account/sync/v1', PW = 'дълга-тестова-парола-42', DAY = 86400e3;
let idN = 0, ipN = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++idN).padStart(12, '0')}`;

function client({ token } = {}) {
  const jar = new Map(), ip = `198.51.100.${(++ipN % 250) + 1}`;
  const b = {
    jar, csrf: null, token, id: 0,
    async req(method, url, body, extra = {}) {
      const headers = { 'x-forwarded-for': ip, ...(b.token ? { authorization: `Bearer ${b.token}` } : {}), ...extra };
      if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
      if (body !== undefined) headers['content-type'] ??= 'application/json';
      if (b.csrf && method !== 'GET' && !('x-csrf-token' in extra)) headers['x-csrf-token'] = b.csrf;
      const res = await app.request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      for (const sc of res.headers.getSetCookie()) { const [pair, ...attrs] = sc.split(';'), [k, v] = pair.split('='); if (attrs.some((a) => /max-age=0/i.test(a)) || v === '') jar.delete(k.trim()); else jar.set(k.trim(), v); }
      let data = null; try { data = await res.clone().json(); } catch { /* не е JSON */ }
      if (data?.csrf) b.csrf = data.csrf;
      return { status: res.status, data, res };
    },
    ops: async (...ops) => { const r = await b.req('POST', `${V}/ops`, { owner: b.id, ops: ops.map((o) => ({ key: uuid(), op: 'put', base: 0, at: Date.now(), ...o })) }); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data.results; },
    one: async (o) => (await b.ops(o))[0],
    pull: async (q = '') => { const r = await b.req('GET', `${V}/changes${q}`); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data; },
    find: async (kind, id) => (await b.pull(`?kinds=${kind}`)).changes.find((c) => c.id === id),
  };
  return b;
}
const tokenIn = (m) => /#token=([A-Za-z0-9_-]+)/.exec(m?.text ?? '')?.[1];
async function web(email) { const b = client(), r = await b.req('POST', '/api/account/login', { email, password: PW }); assert.equal(r.status, 200, JSON.stringify(r.data)); b.id = r.data.user.id; return b; }
async function signup(email) {
  const b = client();
  assert.equal((await b.req('POST', '/api/account/register', { email, password: PW, displayName: 'Тестов Готвач', locale: 'bg', acceptTerms: true })).status, 202);
  assert.equal((await b.req('POST', '/api/account/verify', { token: tokenIn([...memoryOutbox].reverse().find((m) => m.to === email)) })).status, 200);
  return web(email);
}
async function phone(email, name = 'Пробен телефон') {
  const b = client(), r = await b.req('POST', `${V}/devices`, { email, password: PW, name, platform: 'android' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  b.token = r.data.token; b.id = r.data.user.id; b.device = r.data.device;
  return b;
}
const slot = (r, n = 2) => ({ r, n }), entry = (o = {}) => ({ recipe: 'testova-supa', titles: { bg: 'Тестова супа' }, date: '2026-12-01', servings: 2, rating: null, collections: [], family: false, ...o });
const last = (o = {}) => ({ lang: 'bg', titles: { bg: 'Тестова супа' }, rev: 'abc1', keys: ['k1', 'k2', 'k3'], step: 1, servings: 4, base: 4, checks: [0, 2], started: 5, ...o });

const a = await signup('sync-a@example.invalid'), b = await signup('sync-b@example.invalid');

test('без вход, без CSRF, от друг произход, с чужд профил в тялото: нищо не се чете и не се пише', async () => {
  const guest = client();
  for (const [m, u] of [['GET', V], ['GET', `${V}/changes`], ['POST', `${V}/ops`], ['GET', `${V}/photos/${uuid()}`], ['PUT', `${V}/photos/${uuid()}`], ['GET', `${V}/devices`], ['DELETE', `${V}/devices/${uuid()}`]]) {
    const r = await guest.req(m, u, m === 'POST' || m === 'PUT' ? { owner: 1, ops: [] } : undefined);
    assert.equal(r.status, 401, `${m} ${u}`); assert.equal(r.data.code, 'auth');
    assert.equal((await guest.req(m, u, undefined, { authorization: 'Bearer mkd_' + 'x'.repeat(43) })).status, 401);
  }
  const op = { key: uuid(), op: 'put', kind: 'menu', id: '2027-01-04.dinner', data: slot('testova-supa') };
  assert.equal((await a.req('POST', `${V}/ops`, { owner: a.id, ops: [op] }, { 'x-csrf-token': 'x' })).data.code, 'csrf');
  assert.equal((await a.req('POST', `${V}/ops`, { owner: a.id, ops: [op] }, { origin: 'https://drug.example' })).status, 403);
  assert.equal((await a.req('POST', `${V}/ops`, { owner: a.id, ops: [op] }, { 'content-type': 'text/plain' })).status, 415);
  const other = await a.req('POST', `${V}/ops`, { owner: b.id, ops: [op] });
  assert.equal(other.status, 409); assert.equal(other.data.code, 'owner');
  assert.equal((await a.pull()).changes.length, 0);
  assert.match((await a.req('GET', `${V}/changes`)).res.headers.get('cache-control'), /no-store/);
});

test('повторена операция не се изпълнява втори път; същият ключ с друго съдържание се отказва', async () => {
  const op = { key: uuid(), op: 'put', kind: 'menu', id: '2027-01-05.lunch', base: 0, at: Date.now(), data: slot('testova-supa', 3) };
  const send = () => a.req('POST', `${V}/ops`, { owner: a.id, ops: [op] }).then((r) => r.data.results[0]);
  const first = await send(), again = await send();
  assert.equal(first.status, 'ok'); assert.deepEqual({ ...again, repeat: undefined }, { ...first, repeat: undefined }); assert.equal(again.repeat, true);
  op.data = slot('testov-hlyab');
  assert.equal((await send()).code, 'key_reused');
  assert.deepEqual((await a.find('menu', op.id)).data, slot('testova-supa', 3));
  // същият ключ в друг профил е независим
  assert.equal((await b.req('POST', `${V}/ops`, { owner: b.id, ops: [op] })).data.results[0].status, 'ok');
  await b.one({ op: 'delete', kind: 'menu', id: op.id });
});

test('курсор: само новото; страници; изтритото идва като белег; пълното четене не показва стари белези', async () => {
  const start = (await a.pull()).cursor;
  for (let i = 1; i <= 5; i++) await a.one({ kind: 'menu', id: `2027-02-0${i}.dinner`, data: slot('testova-supa', i) });
  await a.one({ op: 'delete', kind: 'menu', id: '2027-02-01.dinner' });
  const seen = []; let cur = start, more = true, pages = 0;
  while (more) { const p = await a.pull(`?cursor=${cur}&limit=2`); seen.push(...p.changes); cur = p.cursor; more = p.more; pages++; }
  assert.equal(pages, 3); assert.equal(seen.length, 5); assert.equal(seen.filter((c) => c.deleted).length, 1);
  assert.deepEqual((await a.pull(`?cursor=${cur}`)).changes, []);
  const all = await a.pull('?kinds=menu'); assert.equal(all.full, true); assert.ok(all.changes.every((c) => !c.deleted));
  // изтрито, докато клиентът чете страниците на пълното сравнение: белегът все пак пристига
  const p1 = await a.pull('?kinds=menu&limit=2'), gone = p1.changes[0].id;
  await a.one({ op: 'delete', kind: 'menu', id: gone });
  const rest = []; let c2 = p1.cursor, m2 = true;
  while (m2) { const p = await a.pull(`?kinds=menu&limit=2&cursor=${c2}`); rest.push(...p.changes); c2 = p.cursor; m2 = p.more; }
  assert.ok(rest.some((c) => c.id === gone && c.deleted));
  for (const q of ['cursor=nещо', 'kinds=menu,parola']) assert.equal((await a.req('GET', `${V}/changes?${encodeURI(q)}`)).status, 400);
});

test('конфликт по време: по-новата промяна печели, старата научава какво е станало', async () => {
  const id = '2027-03-01.dinner', t = Date.now() - 1e6, [r1] = await a.ops({ kind: 'menu', id, at: t, data: slot('testova-supa') });
  assert.equal((await a.one({ kind: 'menu', id, base: r1.ver, at: t + 200, data: slot('testov-hlyab') })).status, 'ok');
  const old = await a.one({ kind: 'menu', id, base: r1.ver, at: t + 100, data: slot('testova-supa', 5) });
  assert.equal(old.status, 'superseded'); assert.deepEqual(old.current.data, slot('testov-hlyab'));
  assert.equal((await a.one({ kind: 'menu', id, base: r1.ver, at: t + 300, data: slot('testova-supa', 6) })).status, 'ok');
  assert.equal((await a.one({ op: 'delete', kind: 'menu', id, base: r1.ver, at: t + 50 })).status, 'kept');
  // часовник напред не печели завинаги: времето се ограничава до часа на сървъра
  await a.one({ kind: 'menu', id, base: 1e9, at: Date.now() + 400 * DAY, data: slot('testova-supa', 7) });
  assert.ok((await a.find('menu', id)).at <= Date.now());
});

test('изтритото не възкръсва от стар клиент; ново добавяне след това е възможно', async () => {
  const t = Date.now() - 1e6;
  const f = await a.one({ kind: 'favorite', id: 'testova-supa', at: t }), del = await a.one({ op: 'delete', kind: 'favorite', id: 'testova-supa', base: f.ver, at: t + 100 });
  assert.deepEqual([f.status, del.status], ['ok', 'ok'], JSON.stringify([f, del]));
  const stale = await a.one({ kind: 'favorite', id: 'testova-supa', base: f.ver, at: t + 50 });
  assert.equal(stale.status, 'deleted'); assert.equal((await a.req('GET', '/api/account/favorites')).data.favorites.length, 0);
  assert.equal((await a.one({ kind: 'favorite', id: 'testova-supa', at: t + 200 })).status, 'ok');
  assert.equal((await a.one({ kind: 'favorite', id: 'chernova' })).code, 'recipe'); // непубликувана рецепта не се издава
  // дневник: изтриването е окончателно, освен при изрична отмяна върху самия белег
  const id = uuid(), e = await a.one({ kind: 'diary', id, data: entry() }), gone = await a.one({ op: 'delete', kind: 'diary', id, base: e.ver });
  assert.equal((await a.one({ kind: 'diary', id, base: e.ver, data: entry({ rating: 5 }) })).status, 'deleted');
  assert.equal((await a.one({ kind: 'diary', id, data: entry() })).status, 'deleted');
  assert.equal((await a.one({ kind: 'diary', id, base: gone.ver, data: entry({ rating: 4 }) })).status, 'ok');
});

test('бележка, редактирана на две места: и двете версии остават; изтрито готвене не губи написаното', async () => {
  const id = uuid(), [, n] = await a.ops({ kind: 'diary', id, data: entry() }, { kind: 'note', id, data: { note: 'обща', changes: '' } });
  assert.equal((await a.one({ kind: 'note', id, base: n.ver, data: { note: 'от телефона', changes: '' } })).status, 'ok');
  const op = { key: uuid(), op: 'put', kind: 'note', id, base: n.ver, at: 5, data: { note: 'от компютъра', changes: 'без сол' } };
  const second = (await a.ops(op))[0];
  assert.equal(second.status, 'copied'); assert.equal(second.current.data.note, 'от телефона');
  await a.ops(op); // повторение: без втора копия
  const copies = (await a.pull('?kinds=copy')).changes.filter((c) => c.data.entry === id);
  // същият текст с нов ключ (два раздела на един браузър): човекът вижда една втора версия, не две еднакви
  const again = await a.one({ kind: 'note', id, base: n.ver, data: { note: 'от компютъра', changes: 'без сол' } });
  assert.deepEqual([again.status, again.copy, (await a.pull('?kinds=copy')).changes.filter((c) => c.data?.entry === id).length], ['copied', copies[0].id, 1]);
  assert.equal(copies.length, 1); assert.deepEqual([copies[0].data.note, copies[0].data.changes, copies[0].data.why, copies[0].data.recipe], ['от компютъра', 'без сол', 'edited', 'testova-supa']);
  // оценката има отделна версия и не пречи на бележката
  const d = await a.find('diary', id), n2 = await a.find('note', id);
  assert.equal((await a.one({ kind: 'diary', id, base: d.ver, data: { rating: 4 } })).status, 'ok');
  assert.equal((await a.one({ kind: 'note', id, base: n2.ver, data: { note: 'от телефона, поправена', changes: '' } })).status, 'ok');
  // изтриване, което не е видяло новата бележка, се отказва
  assert.equal((await a.one({ op: 'delete', kind: 'diary', id, base: d.ver })).status, 'kept');
  const seq = (await a.pull()).seq;
  assert.equal((await a.one({ op: 'delete', kind: 'diary', id, base: seq })).status, 'ok');
  const late = await a.one({ kind: 'note', id, base: n2.ver, data: { note: 'написано без връзка', changes: '', recipe: 'testova-supa' } });
  assert.equal(late.status, 'deleted'); assert.ok(late.copy);
  assert.equal((await a.find('copy', late.copy)).data.note, 'написано без връзка'); assert.equal(await a.find('diary', id), undefined);
  const twin = await a.one({ kind: 'note', id, base: n2.ver, data: { note: 'написано без връзка', changes: '', recipe: 'testova-supa' } }); assert.deepEqual([twin.status, twin.copy], ['deleted', late.copy]);
  assert.equal((await a.one({ op: 'delete', kind: 'copy', id: late.copy })).status, 'ok');
  assert.equal((await a.one({ kind: 'note', id, data: { note: 'x'.repeat(501), changes: '' } })).status, 'invalid');
});

test('списъкът: общ със стария маршрут на магазина, конфликтът връща текущия, нищо не се презаписва', async () => {
  const e = (slug, at) => ({ slug, servings: 2, items: ['вода'], at });
  const l1 = await a.one({ kind: 'list', id: 'main', data: { entries: [e('testova-supa', 10)] } });
  assert.equal(l1.status, 'ok');
  const c = await a.one({ kind: 'list', id: 'main', data: { entries: [e('testov-hlyab', 11)] } });
  assert.equal(c.status, 'conflict'); assert.equal(c.current.data.entries[0].slug, 'testova-supa');
  assert.equal((await a.one({ kind: 'list', id: 'main', base: c.current.ver, data: { entries: [e('testova-supa', 10), e('testov-hlyab', 11)], extra: { m: { a1: { t: 'сол', at: 5 } } } } })).status, 'ok');
  const row = await a.find('list', 'main'); assert.equal(row.data.entries.length, 2); assert.equal(row.data.extra.m.a1.t, 'сол');
  assert.equal((await a.one({ kind: 'list', id: 'main', base: row.ver, data: { entries: Array.from({ length: 61 }, (_, i) => e(`r-${i}`, 1)) } })).status, 'limit');
});

test('последна стъпка без таймери; колекции с отделни рецепти; негодни данни', async () => {
  assert.equal((await a.one({ kind: 'last', id: 'testova-supa', data: { ...last(), timers: { 1: { total: 60, left: 30, end: 9e12 } }, photo: 'x' } })).status, 'ok');
  assert.deepEqual((await a.find('last', 'testova-supa')).data, last());
  assert.equal((await a.one({ kind: 'last', id: 'testova-supa', base: 1e9, data: last({ step: 3 }) })).status, 'invalid');
  const c = 'mhk2-0-abc'; // какъвто е идентификаторът в приложението
  assert.deepEqual((await a.ops({ kind: 'collection', id: c, data: { name: ' За  гости\n', made: 7 } }, { kind: 'collection_item', id: `${c}.testova-supa`, data: { added: 8 } }, { kind: 'collection_item', id: 'lipsva.testova-supa', data: {} })).map((r) => r.status), ['ok', 'ok', 'deleted']);
  const del = await a.one({ op: 'delete', kind: 'collection', id: c, base: (await a.pull()).seq });
  assert.equal(del.status, 'ok'); assert.deepEqual((await a.pull('?kinds=collection,collection_item')).changes, []);
  for (const bad of [{ kind: 'menu', id: '2027-13-01.dinner', data: slot('x') }, { kind: 'menu', id: '__proto__', data: {} }, { kind: 'parola', id: 'x' }, { kind: 'diary', id: 'x', data: {} }, { kind: 'menu', id: '2027-01-01.dinner', data: { r: '<b>', n: 2 } },
    { kind: 'photo', id: uuid(), data: {} }, { kind: 'copy', id: uuid(), data: {} }, { op: 'drop', kind: 'menu', id: 'settings' }, { key: 'x', kind: 'menu', id: 'settings', data: {} }]) assert.equal((await a.one(bad)).status, 'invalid', JSON.stringify(bad));
  assert.equal((await a.req('POST', `${V}/ops`, { owner: a.id, ops: Array(51).fill({}) })).status, 413);
  assert.equal((await a.req('POST', `${V}/ops`, { owner: a.id, ops: [] })).status, 400);
});

test('промените от старите маршрути също влизат в синхронизацията', async () => {
  const cur = (await a.pull()).cursor;
  await a.req('PUT', '/api/account/favorites/testov-hlyab', {});
  const made = (await a.req('POST', '/api/account/recipes/testova-supa/cooked', { note: 'през стария бутон' })).data;
  await a.req('PATCH', `/api/account/cooked/${made.id}`, { note: 'поправена' });
  let got = await a.pull(`?cursor=${cur}`);
  assert.deepEqual(got.changes.map((c) => c.kind).sort(), ['diary', 'favorite', 'note']);
  assert.equal(got.changes.find((c) => c.kind === 'note').data.note, 'поправена');
  await a.req('DELETE', `/api/account/cooked/${made.id}`);
  got = await a.pull(`?cursor=${got.cursor}`);
  assert.deepEqual(got.changes.map((c) => [c.kind, c.deleted]), [['diary', true], ['note', true]]);
});

test('снимки: отделно качване, без повторение, изтритата не се връща', async () => {
  const id = uuid(), ph = uuid(), body = { owner: a.id, entry: id, data: jpeg.toString('base64') };
  await a.one({ kind: 'diary', id, data: entry() });
  assert.equal((await a.req('PUT', `${V}/photos/${ph}`, body)).data.status, 'ok'); assert.equal((await a.req('PUT', `${V}/photos/${ph}`, body)).data.status, 'ok');
  assert.equal((await a.find('photo', ph)).data.entry, id);
  assert.equal((await a.pull('?kinds=diary,note')).changes.some((c) => c.kind === 'photo' || c.data.photos), false); // без избора „Снимки“ не се споменават
  assert.equal((await a.req('GET', `${V}/photos/${ph}`)).res.headers.get('cache-control'), 'private, no-store');
  assert.equal((await a.one({ op: 'delete', kind: 'photo', id: ph })).status, 'ok');
  assert.equal((await a.req('PUT', `${V}/photos/${ph}`, body)).data.status, 'deleted'); assert.equal((await a.req('GET', `${V}/photos/${ph}`)).status, 404);
  assert.equal((await a.req('PUT', `${V}/photos/${uuid()}`, { ...body, owner: b.id })).status, 409);
});

test('друг профил не вижда, не променя и не изтрива нищо – на всеки адрес и за всеки вид', async () => {
  const id = uuid(), ph = uuid();
  await a.ops({ kind: 'diary', id, data: entry() }, { kind: 'note', id, data: { note: 'лично на А', changes: '' } }, { kind: 'menu', id: '2027-05-01.dinner', data: slot('testova-supa') });
  await a.req('PUT', `${V}/photos/${ph}`, { owner: a.id, entry: id, data: jpeg.toString('base64') });
  const before = JSON.stringify((await a.pull()).changes), bp = await phone('sync-b@example.invalid');
  for (const x of [b, bp]) {
    const mine = await x.pull(); assert.equal(mine.user, b.id); assert.ok(!JSON.stringify(mine).includes('лично на А')); assert.deepEqual(mine.changes.filter((c) => !c.deleted), []);
    assert.equal((await x.req('GET', V)).data.counts.diary, 0);
    assert.equal((await x.req('GET', `${V}/photos/${ph}`)).status, 404);
    assert.equal((await x.req('PUT', `${V}/photos/${uuid()}`, { owner: b.id, entry: id, data: jpeg.toString('base64') })).status, 404);
    for (const k of ['diary', 'photo', 'menu', 'copy']) assert.equal((await x.one({ op: 'delete', kind: k, id: k === 'photo' ? ph : k === 'menu' ? '2027-05-01.dinner' : id, base: 1e9 })).status, 'same');
    const n = await x.one({ kind: 'note', id, data: { note: 'опит', changes: '' } }); assert.equal(n.code, 'no_entry'); assert.equal(n.current, undefined);
    assert.equal((await x.req('POST', `${V}/ops`, { owner: a.id, ops: [{ key: uuid(), op: 'delete', kind: 'diary', id, base: 1e9 }] })).status, 409);
    // чужд курсор: друга епоха, а не чужди данни
    assert.equal((await x.req('GET', `${V}/changes?cursor=${(await a.pull()).cursor}`)).status, 410);
  }
  assert.equal(JSON.stringify((await a.pull()).changes), before);
  assert.equal((await a.req('DELETE', `${V}/devices/${bp.device.id}`)).status, 404); assert.equal((await bp.req('GET', V)).status, 200);
});

test('код на устройство: само хеш в базата, важи само за синхронизацията, отписва се сам, отказва се при грешна парола', async () => {
  const p = await phone('sync-a@example.invalid', '  Телефон\u0000 в кухнята ');
  assert.match(p.token, /^mkd_[\w-]{43}$/); assert.equal(p.device.name, 'Телефон в кухнята');
  assert.ok(!JSON.stringify(ctx.db.all('SELECT * FROM sync_devices')).includes(p.token)); assert.equal(p.jar.size, 0);
  assert.equal((await p.one({ kind: 'menu', id: '2027-06-01.dinner', data: slot('testova-supa') })).status, 'ok'); // без CSRF: няма бисквитка, която чужд сайт да ползва
  assert.equal((await p.req('GET', `${V}/changes`, undefined, { origin: 'https://drug.example' })).status, 403);
  for (const [m, u] of [['GET', '/api/account/export'], ['GET', '/api/account/diary'], ['POST', '/api/account/password'], ['POST', '/api/account/delete'], ['GET', '/api/account/comments']]) assert.equal((await p.req(m, u, m === 'POST' ? {} : undefined)).status, 401, u);
  assert.equal((await p.req('GET', '/api/account/me')).data.user, null);
  // грешният код не пада обратно към бисквитката
  assert.equal((await a.req('GET', V, undefined, { authorization: 'Bearer nqma' })).status, 401);
  const list = (await a.req('GET', `${V}/devices`)).data.devices; assert.ok(list.some((d) => d.id === p.device.id)); assert.ok(!JSON.stringify(list).includes('token'));
  const p2 = await phone('sync-a@example.invalid');
  assert.equal((await p.req('DELETE', `${V}/devices/${p2.device.id}`)).status, 404);
  assert.equal((await p.req('DELETE', `${V}/devices/current`)).status, 200); assert.equal((await p.req('GET', V)).status, 401);
  assert.equal((await a.req('DELETE', `${V}/devices/${p2.device.id}`, undefined, { 'x-csrf-token': 'x' })).status, 403);
  assert.equal((await a.req('DELETE', `${V}/devices/${p2.device.id}`)).status, 200); assert.equal((await p2.req('GET', V)).status, 401);
  const wrong = await client().req('POST', `${V}/devices`, { email: 'sync-a@example.invalid', password: 'грешна-парола-1' }); assert.equal(wrong.status, 401); assert.equal(wrong.data.code, 'login');
  const none = await client().req('POST', `${V}/devices`, { email: 'nqma@example.invalid', password: 'грешна-парола-1' }); assert.deepEqual(none.data, wrong.data); // не издава кой имейл е регистриран
  assert.equal((await client().req('POST', `${V}/devices`, { email: 'nqma@example.invalid', password: 'x' }, { 'x-site-language': 'en' })).data.error, 'Wrong email or password.');
});

test('кодовете изтичат и са до 10 на профил', async () => {
  const p = await phone('sync-b@example.invalid'), set = (c, v) => ctx.db.run(`UPDATE sync_devices SET ${c} = ? WHERE id = ?`, v, p.device.id);
  set('last_seen_at', Date.now() - DEVICE.idleMs - 1); assert.equal((await p.req('GET', V)).status, 401);
  const p2 = await phone('sync-b@example.invalid'); ctx.db.run('UPDATE sync_devices SET expires_at = 1 WHERE id = ?', p2.device.id); assert.equal((await p2.req('GET', V)).status, 401);
  while (ctx.db.get('SELECT COUNT(*) AS n FROM sync_devices WHERE user_id = ?', b.id).n < DEVICE.perUser) await phone('sync-b@example.invalid');
  const r = await client().req('POST', `${V}/devices`, { email: 'sync-b@example.invalid', password: PW }); assert.equal(r.status, 409); assert.equal(r.data.code, 'devices');
  ctx.db.run('DELETE FROM sync_devices WHERE user_id = ?', b.id);
});

test('нова парола, изход отвсякъде, спиране и смяна на роля отменят кодовете', async () => {
  const mail = 'sync-c@example.invalid', c = await signup(mail), works = async (p) => (await p.req('GET', V)).status === 200;
  let p = await phone(mail); assert.ok(await works(p));
  await c.req('POST', '/api/account/sessions/revoke-others', {}); assert.ok(!(await works(p)));
  p = await phone(mail); assert.equal((await c.req('POST', '/api/account/password', { current: PW, next: PW + '-нова' })).status, 200); assert.ok(!(await works(p)));
  await c.req('POST', '/api/account/password', { current: PW + '-нова', next: PW });
  p = await phone(mail); await client().req('POST', '/api/account/forgot', { email: mail });
  assert.equal((await client().req('POST', '/api/account/reset', { token: tokenIn([...memoryOutbox].reverse().find((m) => m.to === mail && tokenIn(m))), password: PW })).status, 200); assert.ok(!(await works(p)));
  p = await phone(mail); setUserRoleStatus(ctx, { id: a.id }, c.id, { role: 'moderator' }); assert.ok(!(await works(p)));
  p = await phone(mail); setUserRoleStatus(ctx, { id: a.id }, c.id, { status: 'suspended' }); assert.ok(!(await works(p)));
  assert.equal((await client().req('POST', `${V}/devices`, { email: mail, password: PW })).data.code, 'suspended');
});

test('ограничение на честотата: 429 с Retry-After, нищо не се записва', async () => {
  const t = Date.now(); ctx.db.tx(() => { for (let i = 0; i < 600; i++) ctx.db.run('INSERT INTO rate_events (bucket, at) VALUES (?, ?)', `sync-write:${b.id}`, t); });
  const r = await b.req('POST', `${V}/ops`, { owner: b.id, ops: [{ key: uuid(), op: 'put', kind: 'menu', id: 'settings', data: { start: 1 } }] });
  assert.equal(r.status, 429); assert.equal(r.res.headers.get('retry-after'), '60'); assert.equal(await b.find('menu', 'settings'), undefined);
  ctx.db.run('DELETE FROM rate_events WHERE bucket = ?', `sync-write:${b.id}`);
});

test('дълго отсъствие: махнатите белези искат пълно сравнение, а старата промяна не връща изтритото', async () => {
  const x = await signup('sync-d@example.invalid'), id = uuid();
  const e = await x.one({ kind: 'diary', id, data: entry() }), m = await x.one({ kind: 'menu', id: '2099-01-01.dinner', data: slot('testova-supa') }), old = (await x.pull()).cursor;
  await x.ops({ op: 'delete', kind: 'diary', id, base: e.ver }, { op: 'delete', kind: 'menu', id: '2099-01-01.dinner', base: m.ver });
  ctx.db.run('UPDATE sync_objects SET at = ? WHERE user_id = ? AND deleted = 1', Date.now() - 181 * DAY, x.id); purgeMembers(ctx);
  assert.equal(ctx.db.get('SELECT COUNT(*) AS n FROM sync_objects WHERE user_id = ? AND deleted = 1', x.id).n, 0);
  const r = await x.req('GET', `${V}/changes?cursor=${old}`); assert.equal(r.status, 410); assert.equal(r.data.code, 'cursor_expired');
  assert.deepEqual((await x.pull()).changes, []);
  assert.equal((await x.one({ kind: 'diary', id, base: e.ver, data: entry() })).status, 'deleted');
  assert.equal((await x.one({ kind: 'menu', id: '2099-01-01.dinner', base: m.ver, at: Date.now() - 200 * DAY, data: slot('testova-supa') })).status, 'deleted');
  // минали дни от менюто и стари стъпки се махат сами
  await x.ops({ kind: 'menu', id: '2026-01-01.dinner', data: slot('testova-supa') }, { kind: 'last', id: 'testova-supa', at: Date.now() - 31 * DAY, data: last() }, { kind: 'menu', id: '2099-02-02.lunch', data: slot('testova-supa') });
  purgeMembers(ctx); assert.deepEqual((await x.pull()).changes.map((c) => c.id), ['2099-02-02.lunch']);
});

test('връщане от копие: новата епоха иска пълно сравнение', async () => {
  const dir = createBackup(ctx, { stamp: '20261229000001' }).dir, before = (await a.pull()).cursor;
  const root = fs.mkdtempSync(path.join(ctx.config.dataDir, 'vr-')), paths = { db: path.join(root, 'cms.sqlite'), secret: path.join(root, 'secret.key'), backups: path.join(root, 'b') };
  restoreDatabase({ paths }, dir, { recoveryStamp: 'recovery-1' });
  const db = openDb(paths.db), s = db.get('SELECT epoch, seq FROM sync_state WHERE user_id = ?', a.id); db.close();
  assert.equal(String(s.seq), before.split('.')[1]); assert.notEqual(s.epoch, before.split('.')[0]);
  assert.equal((await a.req('GET', `${V}/changes?cursor=${s.epoch}.${s.seq}`)).status, 410);
});

test('износът съдържа новите данни без кодове; изтриването на профила маха всичко', async () => {
  const mail = 'sync-e@example.invalid', x = await signup(mail), p = await phone(mail), id = uuid();
  await x.ops({ kind: 'favorite', id: 'testova-supa' }, { kind: 'diary', id, data: entry() }, { kind: 'note', id, data: { note: 'н', changes: '' } }, { kind: 'menu', id: '2099-05-01.dinner', data: slot('testova-supa') }, { kind: 'list', id: 'main', data: { entries: [{ slug: 'testova-supa', servings: 1, items: ['вода'] }] } },
    { kind: 'last', id: 'testova-supa', data: last() }, { kind: 'collection', id: 'k1', data: { name: 'За гости' } }, { kind: 'collection_item', id: 'k1.testova-supa', data: {} });
  await x.req('PUT', `${V}/photos/${uuid()}`, { owner: x.id, entry: id, data: jpeg.toString('base64') });
  const ex = (await x.req('GET', '/api/account/export')).data.sync;
  assert.equal(ex.menu[0].r, 'testova-supa'); assert.equal(ex.lastSteps[0].step, 1); assert.deepEqual(ex.collections[0].recipes, ['testova-supa']); assert.equal(ex.devices[0].name, 'Пробен телефон');
  assert.ok(!JSON.stringify(ex).includes(p.token));
  assert.equal((await x.req('POST', '/api/account/delete', { password: PW })).status, 200);
  assert.equal((await p.req('GET', V)).status, 401);
  for (const t of ['sync_state', 'sync_objects', 'sync_ops', 'sync_devices']) assert.equal(ctx.db.get(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = ?`, x.id).n, 0, t);
  assert.deepEqual(ctx.db.all('PRAGMA foreign_key_check'), []);
});

test('в журналите няма съдържание, имейли или кодове', async () => {
  const lines = [], keep = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(keep)) console[k] = (...x) => lines.push(x.join(' '));
  const p = await phone('sync-a@example.invalid');
  try {
    await p.ops({ kind: 'diary', id: uuid(), data: entry() }, { kind: 'note', id: uuid(), data: { note: 'много лична бележка', changes: '' } }, { kind: 'menu', id: 'x', data: {} });
    await p.req('GET', `${V}/changes`); await p.req('POST', `${V}/ops`, { owner: 0, ops: [] });
  } finally { Object.assign(console, keep); }
  assert.deepEqual(lines, []);
  const kept = JSON.stringify([ctx.db.all('SELECT * FROM audit_events'), ctx.db.all('SELECT * FROM rate_events'), ctx.db.all('SELECT * FROM sync_ops')]);
  for (const secret of ['много лична бележка', 'sync-a@example.invalid', p.token]) assert.ok(!kept.includes(secret), secret);
});

test('миграция 011 върху база с данни; заявките на старата версия работят след нея', () => {
  const dir = fs.mkdtempSync(path.join(ctx.config.dataDir, 'mig-')), old = path.join(dir, 'sql'), src = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
  fs.mkdirSync(old); for (const f of fs.readdirSync(src)) if (parseInt(f, 10) < 11) fs.copyFileSync(path.join(src, f), path.join(old, f));
  const db = openDb(path.join(dir, 'x.sqlite')); migrate(db, old);
  for (const id of [1, 2]) db.run("INSERT INTO users (id, email, display_name, password_hash, created_at, updated_at) VALUES (?, ?, 'М', 'x', 1, 1)", id, `m${id}@example.invalid`);
  const list = JSON.stringify([{ slug: 'testova-supa', servings: 2, items: ['вода'] }]);
  db.run("INSERT INTO favorites VALUES (1, 'testova-supa', 5)"); db.run("INSERT INTO favorites VALUES (2, 'testov-hlyab', 6)");
  db.run("INSERT INTO cook_events (user_id, uid, recipe_slug, cooked_at, note, created_at, updated_at) VALUES (1, 'u-1', 'testova-supa', 7, 'стара', 7, 7), (1, 'u-2', 'testova-supa', 8, NULL, 8, 8)");
  db.run("INSERT INTO diary_deleted VALUES (1, 'u-0', 9)"); db.run('INSERT INTO shopping_lists VALUES (1, 4, ?, 10)', list);
  const dump = () => ['favorites', 'cook_events', 'diary_deleted', 'shopping_lists', 'users'].map((t) => JSON.stringify(db.all(`SELECT * FROM ${t}`))).join(), was = dump();
  const added = migrate(db, src); assert.equal(added[0], '011_sync.sql'); assert.equal(dump(), was, 'заварените данни са непокътнати');
  const feed = (u) => db.all('SELECT kind, id, deleted FROM sync_objects WHERE user_id = ? ORDER BY seq', u).map((r) => `${r.kind}:${r.id}${r.deleted ? '†' : ''}`);
  assert.deepEqual(feed(1), ['favorite:testova-supa', 'diary:u-1', 'diary:u-2', 'note:u-1', 'diary:u-0†', 'list:main']); assert.deepEqual(feed(2), ['favorite:testov-hlyab']);
  // заявките, които изпълнява версията отпреди 011
  db.run("INSERT OR IGNORE INTO favorites (user_id, recipe_slug, created_at) VALUES (1, 'testova-supa', 11)"); db.run('DELETE FROM favorites WHERE user_id = ? AND recipe_slug = ?', 1, 'testova-supa');
  db.run('INSERT OR REPLACE INTO shopping_lists (user_id, rev, data, updated_at) VALUES (?, ?, ?, ?)', 1, 5, '[]', 12);
  db.run('UPDATE cook_events SET note = ?, updated_at = ? WHERE uid = ?', 'нова', 13, 'u-2'); db.run("INSERT INTO cook_events (user_id, recipe_slug, cooked_at, created_at, updated_at) VALUES (1, 'testova-supa', 5, 5, 5)");
  db.run("UPDATE cook_events SET uid = 'u-3' WHERE uid IS NULL"); db.run("DELETE FROM cook_events WHERE uid = 'u-1'"); db.run("INSERT OR REPLACE INTO diary_deleted (user_id, uid, deleted_at) VALUES (1, 'u-1', 14)");
  assert.deepEqual(feed(1), ['diary:u-2', 'diary:u-0†', 'favorite:testova-supa†', 'list:main', 'note:u-2', 'diary:u-3', 'diary:u-1†', 'note:u-1†']);
  assert.equal(db.get('SELECT seq FROM sync_state WHERE user_id = 1').seq, 12, 'броячът не се нулира от INSERT OR REPLACE');
  db.run('DELETE FROM users WHERE id = 1'); assert.deepEqual(feed(1), []); assert.deepEqual(db.all('PRAGMA foreign_key_check'), []); assert.equal(feed(2).length, 1);
  // връщане назад: само новото се маха, старите данни остават
  const back = /```sql\n([\s\S]+?)```/.exec(fs.readFileSync(path.join(src, '..', 'rollback', '011_sync.md'), 'utf8'))[1];
  db.exec(back); assert.deepEqual(db.all("SELECT name FROM sqlite_master WHERE name LIKE '%sync%'"), []); db.run("INSERT INTO favorites VALUES (2, 'testova-supa', 7)"); assert.equal(db.all('SELECT * FROM favorites').length, 2);
  assert.ok(migrate(db, src).includes('011_sync.sql')); assert.equal(feed(2).length, 2); db.close();
});

test('видовете в договора са точно тези', () => { assert.deepEqual([...KINDS].sort(), ['collection', 'collection_item', 'copy', 'diary', 'favorite', 'last', 'list', 'menu', 'note', 'photo']); });

test('изпълнените операции имат таван за профил: махат се най-старите, чуждите не се пипат, повторението на последната пак важи', async () => {
  const x = await signup('sync-cap@example.invalid'), y = await signup('sync-cap2@example.invalid'), was = SYNC.opsKeep;
  const n = (u) => ctx.db.get('SELECT COUNT(*) AS n FROM sync_ops WHERE user_id = ?', u.id).n;
  await y.ops(...[1, 2, 3, 4, 5].map((d) => ({ kind: 'menu', id: `2099-03-0${d}.lunch`, data: slot('testova-supa') })));
  SYNC.opsKeep = 3;
  try {
    const key = uuid(), op = { key, kind: 'menu', id: '2099-03-06.lunch', at: Date.now(), data: slot('testova-supa') };
    await x.ops(...[1, 2, 3, 4].map((d) => ({ kind: 'menu', id: `2099-03-0${d}.lunch`, data: slot('testova-supa') })));
    const first = await x.one(op); assert.equal(first.status, 'ok');
    assert.equal(n(x), 3); assert.equal(n(y), 5);
    const again = await x.one(op); assert.equal(again.repeat, true); assert.equal(again.ver, first.ver);
    assert.equal((await x.pull('?kinds=menu')).changes.length, 5); // самите записи остават
  } finally { SYNC.opsKeep = was; }
});
