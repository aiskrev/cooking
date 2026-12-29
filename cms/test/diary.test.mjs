// F17: личният дневник в профила – само на собственика, CSRF, повторяемо създаване, снимки без EXIF извън сайта,
// изтриване (на запис и на профил), износ, лична оценка без общ рейтинг, миграция върху база с данни.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { makeCtx } from './helpers.mjs';

process.env.MAIL_TRANSPORT = 'memory';
process.env.SITE_URL = 'http://localhost:8080';
const { ctx, cleanup } = await makeCtx({ recipes: { 'testova-supa': {} } });
const { createApp } = await import('../app.mjs');
const { memoryOutbox } = await import('../lib/mailer.mjs');
const { openDb, migrate } = await import('../lib/db.mjs');
const { purgeMembers } = await import('../lib/members.mjs');
const { createBackup } = await import('../lib/backup.mjs');
const app = createApp(ctx);
test.after(cleanup);
const slug = 'testova-supa';
const PW = 'дълга-тестова-парола-42';
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
// ---------- помощници: „браузър“ с бисквитки ----------
let ipN = 0;
function browser(ip = `198.51.${Math.floor(++ipN / 250)}.${(ipN % 250) + 1}`) {
  const jar = new Map();
  let csrf = null;
  const b = {
    jar,
    get csrf() { return csrf; },
    set csrf(v) { csrf = v; },
    async req(method, path, body, extra = {}) {
      const headers = { 'x-forwarded-for': ip, ...extra };
      if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
      if (body !== undefined) headers['content-type'] = 'application/json';
      if (csrf && method !== 'GET' && !('x-csrf-token' in extra)) headers['x-csrf-token'] = csrf;
      const res = await app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      for (const sc of res.headers.getSetCookie()) {
        const [pair, ...attrs] = sc.split(';');
        const [k, v] = pair.split('=');
        if (attrs.some((a) => /max-age=0/i.test(a)) || v === '') jar.delete(k.trim()); else jar.set(k.trim(), v);
      }
      let data = null;
      try { data = await res.clone().json(); } catch { /* не е JSON */ }
      if (data?.csrf) csrf = data.csrf;
      return { status: res.status, data, res };
    },
  };
  return b;
}
const lastMail = (to) => [...memoryOutbox].reverse().find((m) => m.to === to);
const tokenIn = (m) => /#token=([A-Za-z0-9_-]+)/.exec(m?.text ?? '')?.[1];

async function signup(email, name = 'Тестов Готвач', { verify = true } = {}) {
  const b = browser();
  const r = await b.req('POST', '/api/account/register', { email, password: PW, displayName: name, locale: 'bg', acceptTerms: true });
  assert.equal(r.status, 202, JSON.stringify(r.data));
  if (verify) assert.equal((await b.req('POST', '/api/account/verify', { token: tokenIn(lastMail(email)) })).status, 200);
  const l = await b.req('POST', '/api/account/login', { email, password: PW });
  assert.equal(l.status, 200, JSON.stringify(l.data));
  b.user = l.data.user;
  return b;
}

const a = await signup('diary-a@example.invalid', 'Първи'), b = await signup('diary-b@example.invalid', 'Втори', { verify: false });
const entry = (who, x = {}) => ({ owner: who.user.id, recipe: slug, titles: { bg: 'Супа' }, date: '2025-04-20', servings: 6, rating: 5, note: 'Тайна бележка', changes: 'Повече копър', collections: ['Неделя'], family: true, created: 1000, updated: 2000, ...x });
const list = async (who) => (await who.req('GET', '/api/account/diary')).data.entries;
const picture = async () => (await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#a42' } }).jpeg().withExif({ IFD0: { Copyright: 'GPS-SECRET-PLACE' } }).toBuffer());
const photoFile = (who, id) => path.join(ctx.paths.diary, String(who.user.id), `${id}.webp`);

test('създаване и промяна по клиентски UUID: повторната заявка не дублира', async () => {
  for (let i = 0; i < 2; i++) assert.equal((await a.req('PUT', `/api/account/diary/${ID(1)}`, entry(a))).status, 200);
  assert.deepEqual(await list(a), [{ id: ID(1), recipe: slug, titles: { bg: 'Супа' }, date: '2025-04-20', servings: 6, rating: 5, note: 'Тайна бележка', changes: 'Повече копър', collections: ['Неделя'], family: true, photos: [], created: 1000, updated: 2000 }]);
  assert.equal((await a.req('PUT', `/api/account/diary/${ID(1)}`, entry(a, { rating: 2, updated: 3000 }))).data.created, false);
  assert.equal((await list(a))[0].rating, 2);
});

test('личната оценка не се смесва с общата оценка на рецептата', async () => {
  const c = (await a.req('GET', `/api/public/recipes/${slug}/community`)).data;
  assert.deepEqual([c.rating.count, c.rating.average ?? c.rating.avg ?? 0, c.rating.mine ?? null], [0, 0, null]);
  assert.equal(ctx.db.get('SELECT COUNT(*) AS n FROM ratings').n, 0);
  assert.ok(!JSON.stringify(c).includes('Тайна'));
});

test('проверки: вход, CSRF, чужд произход, граници, размер', async () => {
  const anon = browser();
  assert.equal((await anon.req('GET', '/api/account/diary')).status, 401);
  assert.equal((await anon.req('PUT', `/api/account/diary/${ID(2)}`, entry(a))).status, 401);
  assert.equal((await a.req('PUT', `/api/account/diary/${ID(2)}`, entry(a), { 'x-csrf-token': 'x' })).status, 403);
  assert.equal((await a.req('PUT', `/api/account/diary/${ID(2)}`, entry(a), { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' })).status, 403);
  for (const x of [{ date: '2025-02-30' }, { date: '2999-01-01' }, { recipe: '../x' }, { servings: 0 }, { rating: 6 }, { note: 'а'.repeat(501) }, { collections: 'x' }])
    assert.equal((await a.req('PUT', `/api/account/diary/${ID(2)}`, entry(a, x))).status, 400, JSON.stringify(x));
  assert.equal((await a.req('PUT', `/api/account/diary/${ID(2)}`, entry(a, { extra: 'а'.repeat(20000) }))).status, 413);
  assert.equal((await a.req('PUT', '/api/account/diary/1', entry(a))).status, 404);
  assert.equal((await list(a)).length, 1);
});

test('снимка: проверка на типа, преоразмеряване, без EXIF, извън сайта, частно подаване', async () => {
  const src = await picture();
  assert.ok(src.includes('GPS-SECRET-PLACE'));
  const put = (data, id = ID(10)) => a.req('PUT', `/api/account/diary/${ID(1)}/photos/${id}`, { owner: a.user.id, data });
  assert.equal((await put(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64'))).status, 415);
  assert.equal((await put(Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]).toString('base64'))).status, 415);
  assert.equal((await put('A'.repeat(5 * 1024 * 1024))).status, 413);
  assert.equal((await put(src.toString('base64'))).status, 200);
  assert.equal((await put(src.toString('base64'))).status, 200, 'повторна заявка');
  assert.deepEqual((await list(a))[0].photos, [ID(10)]);
  const file = photoFile(a, ID(10)), meta = await sharp(file).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ['webp', 1600, 800, undefined]);
  assert.ok(!fs.readFileSync(file).includes('GPS-SECRET'));
  assert.ok(path.relative(ctx.config.contentDir, file).startsWith('..') && !file.includes('releases'));
  const res = await a.req('GET', `/api/account/diary/photos/${ID(10)}`);
  assert.deepEqual([res.status, res.res.headers.get('content-type'), res.res.headers.get('cache-control')], [200, 'image/webp', 'private, no-store']);
  for (let i = 11; i < 14; i++) assert.equal((await put(src.toString('base64'), ID(i))).status, 200);
  assert.equal((await put(src.toString('base64'), ID(14))).status, 409, 'до 4 към запис');
});

test('втори потребител не вижда и не променя записите и снимките на първия', async () => {
  const src = (await picture()).toString('base64'), before = await list(a);
  assert.deepEqual(await list(b), []);
  assert.equal((await b.req('GET', `/api/account/diary/photos/${ID(10)}`)).status, 404);
  assert.equal((await b.req('DELETE', `/api/account/diary/photos/${ID(10)}`)).status, 404);
  assert.equal((await b.req('DELETE', `/api/account/diary/${ID(1)}`)).status, 404);
  assert.equal((await b.req('PUT', `/api/account/diary/${ID(1)}/photos/${ID(20)}`, { owner: b.user.id, data: src })).status, 404);
  // същият UUID при друг профил е отделен, празен запис; чуждият не се пипа
  assert.equal((await b.req('PUT', `/api/account/diary/${ID(1)}`, entry(b, { note: 'на втория' }))).data.created, true);
  // раздел от предишния профил: отказ
  assert.equal((await b.req('PUT', `/api/account/diary/${ID(3)}`, entry(a))).status, 409);
  const event = ctx.db.get('SELECT id FROM cook_events WHERE user_id = ? AND uid = ?', a.user.id, ID(1)).id;
  assert.equal((await b.req('PATCH', `/api/account/cooked/${event}`, { note: 'чужда' })).status, 404);
  assert.equal((await b.req('DELETE', `/api/account/cooked/${event}`)).status, 404);
  assert.ok(!JSON.stringify((await b.req('GET', '/api/account/export')).data).includes('Тайна'));
  assert.deepEqual(await list(a), before);
});

test('„Сготвих“ продължава да работи и се вижда в дневника с истинската си дата', async () => {
  const r = await a.req('POST', `/api/account/recipes/${slug}/cooked`, { servings: 3 });
  assert.equal(r.status, 201);
  const e = (await list(a)).find((x) => x.id === r.data.uid);
  assert.deepEqual([e.servings, e.rating, e.collections, e.family], [3, null, [], false]);
  const row = ctx.db.get('SELECT cooked_at FROM cook_events WHERE uid = ?', r.data.uid);
  assert.equal(e.date, new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(row.cooked_at));
  // непроменена дата пази часа на отметката
  await a.req('PUT', `/api/account/diary/${e.id}`, entry(a, { date: e.date, note: 'после' }));
  assert.equal(ctx.db.get('SELECT cooked_at FROM cook_events WHERE uid = ?', e.id).cooked_at, row.cooked_at);
  assert.equal((await a.req('GET', '/api/account/cooked?page=1')).data.total, 2);
});

test('износ на личните данни и резервно копие включват дневника и снимките', async () => {
  const d = (await a.req('GET', '/api/account/export')).data;
  const e = d.diary.find((x) => x.id === ID(1));
  assert.deepEqual([e.rating, e.note, e.photos.length], [2, 'Тайна бележка', 4]);
  assert.ok(Buffer.from(e.photos[0].data, 'base64').length > 100);
  const { manifest } = createBackup(ctx, {});
  assert.ok(manifest.files[`diary/${a.user.id}/${ID(10)}.webp`]);
});

test('изтриване: запис с белег и файлове; повторно е безвредно; файлове без запис се чистят', async () => {
  assert.equal((await a.req('DELETE', `/api/account/diary/photos/${ID(13)}`)).status, 200);
  assert.ok(!fs.existsSync(photoFile(a, ID(13))));
  for (let i = 0; i < 2; i++) assert.equal((await a.req('DELETE', `/api/account/diary/${ID(1)}`)).status, 200);
  assert.ok(![10, 11, 12].some((i) => fs.existsSync(photoFile(a, ID(i)))));
  assert.ok(ctx.db.get('SELECT deleted_at FROM diary_deleted WHERE user_id = ? AND uid = ?', a.user.id, ID(1)));
  // изрично връщане (отмяна, внос) маха белега
  await a.req('PUT', `/api/account/diary/${ID(1)}`, entry(a));
  assert.ok(!ctx.db.get('SELECT 1 AS x FROM diary_deleted WHERE user_id = ? AND uid = ?', a.user.id, ID(1)));
  const orphan = photoFile(a, ID(99));
  fs.writeFileSync(orphan, 'x'); fs.utimesSync(orphan, new Date(0), new Date(0));
  purgeMembers(ctx);
  assert.ok(!fs.existsSync(orphan));
});

test('редакция от стара версия: 409 вместо тихо презаписване; изтрит запис не се връща сам; белегът изтича след 180 дни', async () => {
  const url = `/api/account/diary/${ID(41)}`, get = async () => (await a.req('GET', '/api/account/diary')).data.entries.find((e) => e.id === ID(41));
  await a.req('PUT', url, entry(a, { updated: 1000 })); const base = (await get()).updated;
  assert.equal((await a.req('PUT', url, entry(a, { note: 'От А', updated: 2000, base }))).status, 200);
  const late = await a.req('PUT', url, entry(a, { note: 'От Б', updated: 3000, base })); assert.deepEqual([late.status, late.data.code], [409, 'changed']); assert.equal((await get()).note, 'От А');
  assert.equal((await a.req('PUT', url, entry(a, { note: 'От Б', updated: 3000, base: (await get()).updated }))).status, 200);
  await a.req('DELETE', url);
  const gone = await a.req('PUT', url, entry(a, { note: 'От А', base: 3000 })); assert.deepEqual([gone.status, gone.data.code], [409, 'gone']); assert.equal(await get(), undefined);
  const mark = () => ctx.db.get('SELECT 1 AS x FROM diary_deleted WHERE user_id = ? AND uid = ?', a.user.id, ID(41));
  const age = (days) => { ctx.db.run('UPDATE diary_deleted SET deleted_at = ? WHERE uid = ?', Date.now() - days * 86400e3, ID(41)); purgeMembers(ctx); };
  age(179); assert.ok(mark()); age(181); assert.ok(!mark());
});

test('изтриване на профил маха записите и снимките', async () => {
  const src = (await picture()).toString('base64');
  await a.req('PUT', `/api/account/diary/${ID(1)}/photos/${ID(30)}`, { owner: a.user.id, data: src });
  assert.ok(fs.existsSync(photoFile(a, ID(30))));
  assert.equal((await a.req('POST', '/api/account/delete', { password: PW })).status, 200);
  assert.ok(!fs.existsSync(path.join(ctx.paths.diary, String(a.user.id))));
  for (const t of ['cook_events', 'diary_photos', 'diary_deleted']) assert.equal(ctx.db.get(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = ?`, a.user.id).n, 0, t);
});

test('миграция 010 върху база с данни; заявките на старата версия работят след нея', () => {
  const dir = fs.mkdtempSync(path.join(ctx.config.dataDir, 'mig-')), old = path.join(dir, 'sql');
  const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
  fs.mkdirSync(old);
  for (const f of fs.readdirSync(src)) if (parseInt(f, 10) < 10) fs.copyFileSync(path.join(src, f), path.join(old, f));
  const db = openDb(path.join(dir, 'x.sqlite'));
  migrate(db, old);
  db.run("INSERT INTO users (id, email, display_name, password_hash, created_at, updated_at) VALUES (1, 'm@example.invalid', 'М', 'x', 1, 1)");
  for (const at of [1700000000000, 1710000000000]) db.run("INSERT INTO cook_events (user_id, recipe_slug, cooked_at, servings, note, created_at, updated_at) VALUES (1, 'testova-supa', ?, 4, 'стара', ?, ?)", at, at, at);
  fs.copyFileSync(path.join(src, '010_diary.sql'), path.join(old, '010_diary.sql')); // само тя: следващите миграции имат свои тестове
  assert.deepEqual(migrate(db, old), ['010_diary.sql']);
  const rows = db.all('SELECT * FROM cook_events ORDER BY cooked_at');
  assert.deepEqual(rows.map((r) => [r.cooked_at, r.note, r.cooked_on, r.family]), [[1700000000000, 'стара', null, 0], [1710000000000, 'стара', null, 0]]);
  for (const r of rows) assert.match(r.uid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(rows[0].uid, rows[1].uid);
  // както пише и чете предишната версия
  db.run("INSERT INTO cook_events (user_id, recipe_slug, cooked_at, servings, note, created_at, updated_at) VALUES (1, 'testova-supa', 5, NULL, NULL, 5, 5)");
  assert.equal(db.all('SELECT id, recipe_slug AS slug, cooked_at AS cookedAt, servings, note FROM cook_events WHERE user_id = 1').length, 3);
  db.run('DELETE FROM cook_events WHERE id = ? AND user_id = 1', rows[0].id);
  db.run('DELETE FROM users WHERE id = 1');
  assert.deepEqual(db.all('PRAGMA foreign_key_check'), []);
  db.close?.();
});
