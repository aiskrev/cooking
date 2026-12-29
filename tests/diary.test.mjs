import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanEntry, collectionsOf, dayOf, emptyDiary, filterEntries, fit, makeEntry, makeFile, newId, parseDiary, parseFile, planImport, put, recentSame, remove, retag, sniffImage, MAX, mergeEdit, replaced, GONE_KEEP_MS } from '../src/lib/diary/model.ts';

const now = new Date(2026, 11, 26, 18, 30).getTime();
const make = (x = {}, at = now) => makeEntry({ recipe: 'kozunak', titles: { bg: 'Козунак', en: 'Easter bread' }, ...x }, at);

test('отделни събития: дата, порции, лична оценка, бележки, промени; повторно готвене', () => {
  let d = put(emptyDiary(), make({ servings: 6, rating: 4, note: 'Добър', changes: 'По-малко захар' }));
  d = put(d, make({}, now + 86400e3));
  assert.equal(d.entries.length, 2);
  assert.notEqual(d.entries[0].id, d.entries[1].id);
  assert.equal(d.entries[0].date, '2026-12-26');
  assert.equal(d.entries[1].date, '2026-12-27');
  assert.deepEqual([d.entries[0].servings, d.entries[0].rating, d.entries[0].note, d.entries[0].changes], [6, 4, 'Добър', 'По-малко захар']);
});

test('два клика: същата рецепта в кратък прозорец не прави нов запис; повторната заявка със същия id не дублира', () => {
  const e = make();
  let d = put(emptyDiary(), e);
  assert.equal(recentSame(d.entries, 'kozunak', now + 400)?.id, e.id);
  assert.equal(recentSame(d.entries, 'kozunak', now + 60_000), undefined);
  assert.equal(recentSame(d.entries, 'chushki', now + 400), undefined);
  d = put(d, e);
  assert.equal(d.entries.length, 1);
});

test('повреден запис: не спира, брои се, годните остават; дата не се измисля', () => {
  assert.deepEqual(parseDiary('{"v":1,'), { diary: emptyDiary(), damaged: 1 });
  assert.equal(parseDiary('{"v":7,"entries":[]}').damaged, 1);
  assert.equal(parseDiary(undefined).damaged, 0);
  const good = make();
  const r = parseDiary(JSON.stringify({ v: 1, entries: [good, { ...good, id: newId(), date: undefined }, null, { id: 'x' }, good], gone: { bad: 1, [newId()]: 5 } }));
  assert.deepEqual(r.diary.entries, [good]);
  assert.equal(r.damaged, 4);
  assert.equal(Object.keys(r.diary.gone).length, 1);
  assert.equal(cleanEntry({ ...good, date: '2026-02-30' }), null);
  assert.equal(cleanEntry({ ...good, recipe: '../x' }), null);
});

test('граници: оценка 1–5, порции 1–48, дължини, снимки и колекции', () => {
  const e = make({ rating: 9, servings: 0, note: 'а'.repeat(900), collections: ' Коледа, коледа ,Неделя,, ' });
  assert.equal(e.rating, null);
  assert.equal(e.servings, null);
  assert.equal(e.note.length, MAX.note);
  assert.deepEqual(e.collections, ['Коледа', 'Неделя']);
  assert.equal(cleanEntry({ ...e, photos: Array.from({ length: 9 }, () => newId()) }).photos.length, MAX.photos);
});

test('изтриване оставя белег; връщането го маха', () => {
  const e = make();
  const d = remove(put(emptyDiary(), e), e.id, now + 5);
  assert.deepEqual(d.entries, []);
  assert.equal(d.gone[e.id], now + 5);
  assert.deepEqual(put(d, e).gone, {});
});

test('филтри, колекции и семейни записи', () => {
  const a = make({ rating: 5, family: true, collections: ['Коледа'], note: 'при баба' }, now);
  const b = make({ recipe: 'chushki-byurek', titles: { bg: 'Чушки бюрек' }, rating: 3, date: '2025-08-01' }, now + 1);
  const t = (e) => e.titles.bg;
  const ids = (f) => filterEntries([b, a], f, t).map((e) => e.id);
  assert.deepEqual(ids({}), [a.id, b.id]);
  assert.deepEqual(ids({ q: 'БАБА' }), [a.id]);
  assert.deepEqual(ids({ q: 'чушки' }), [b.id]);
  assert.deepEqual(ids({ rating: 4 }), [a.id]);
  assert.deepEqual(ids({ family: true }), [a.id]);
  assert.deepEqual(ids({ year: '2025' }), [b.id]);
  assert.deepEqual(ids({ collection: 'Коледа' }), [a.id]);
  assert.deepEqual(collectionsOf([a, b]), ['Коледа']);
  assert.deepEqual(retag([a, b], 'Коледа', 'Празници', now + 9).map((e) => e.collections), [['Празници']]);
  assert.deepEqual(retag([a, b], 'Коледа', '', now + 9)[0].collections, []);
});

test('износ и внос: JSON с версия; повторен внос не удвоява; по-новото печели; чужд файл се отказва', () => {
  const a = make({ note: 'едно' }), photo = { id: newId(), type: 'image/jpeg', data: '/9j/AAAA' };
  const file = JSON.stringify(makeFile([{ ...a, photos: [photo.id] }], [photo], now));
  const p = parseFile(file);
  assert.equal(p.entries.length, 1);
  assert.equal(p.photos.get(photo.id).data, photo.data);
  const first = planImport([], p.entries);
  assert.deepEqual([first.added, first.updated, first.same], [1, 0, 0]);
  const again = planImport(first.write, parseFile(file).entries);
  assert.deepEqual([again.added, again.updated, again.same, again.write.length], [0, 0, 1, 0]);
  assert.equal(planImport(first.write, [{ ...p.entries[0], note: 'две', updated: now + 1 }]).updated, 1);
  for (const bad of ['', 'x', '[]', '{"app":"друго","v":1,"entries":[]}', '{"app":"moderna-kuhnya-diary","v":2,"entries":[]}']) assert.equal(parseFile(bad), null, bad);
  assert.equal(parseFile(JSON.stringify(makeFile([{ id: 'x' }], [{ id: newId(), type: 'text/html', data: 'PHN2Zz4=' }], now))).skipped, 1);
});

test('тип на снимка по подписа, не по името; оразмеряване', () => {
  const b = (...x) => { const u = new Uint8Array(20); u.set(x); return u; };
  const s = (t, at = 0) => [...new Array(at).fill(0), ...Buffer.from(t)];
  assert.equal(sniffImage(b(0xff, 0xd8, 0xff)), 'jpeg');
  assert.equal(sniffImage(b(0x89, ...Buffer.from('PNG'))), 'png');
  assert.equal(sniffImage(b(...Buffer.from('RIFF1234WEBP'))), 'webp');
  assert.equal(sniffImage(b(...s('ftypheic', 4))), 'heic');
  assert.equal(sniffImage(b(...Buffer.from('<svg onload=alert(1)>'.slice(0, 20)))), null);
  assert.equal(sniffImage(new Uint8Array(3)), null);
  assert.deepEqual(fit(4000, 3000), [1600, 1200]);
  assert.deepEqual(fit(800, 600), [800, 600]);
  assert.equal(dayOf(now), '2026-12-26');
});

test('един запис, отворен на две места: двете промени се събират, нищо не изчезва мълчаливо', () => {
  const base = { ...makeEntry({ recipe: 'kozunak', titles: { bg: 'Козунак' }, collections: ['Великден'] }, now), note: 'Стара' };
  const a = { ...base, note: 'Стара. От А', rating: 5, photos: [newId()], updated: 2000 }, b = { ...base, changes: 'По-малко захар', collections: ['Великден', 'Любими'], updated: 3000 };
  const m = mergeEdit(base, a, b);
  assert.deepEqual([m.note, m.changes, m.rating, m.collections, m.photos], ['Стара. От А', 'По-малко захар', 5, ['Великден', 'Любими'], a.photos]);
  assert.equal(mergeEdit(base, { ...base, note: 'Едно' }, { ...base, note: 'Друго' }).note, 'Едно\n\nДруго');
  assert.equal(mergeEdit(base, { ...base, note: '' }, { ...base, rating: 3 }).note, '', 'изтритият другаде текст не се връща, ако не е пипан тук');
  assert.equal(mergeEdit(base, { ...base, note: 'а'.repeat(400) }, { ...base, note: 'б'.repeat(400) }), null, 'не се побира: решава човекът');
});
test('заменена стойност се отчита: оценка и порции, сменени различно на двете места', () => {
  const base = makeEntry({ recipe: 'x', titles: {}, servings: 4 }, Date.parse('2026-01-05T10:00:00Z'));
  assert.deepEqual(replaced(base, { ...base, rating: 2, servings: 6 }, { ...base, rating: 4, servings: 8 }), ['servings', 'rating']);
  assert.deepEqual(replaced(base, { ...base, rating: 2 }, { ...base, servings: 8 }), [], 'различни полета – нищо не се заменя');
  assert.deepEqual(replaced(base, { ...base, rating: 3 }, { ...base, rating: 3 }), []);
  assert.deepEqual(replaced(base, { ...base, note: 'а' }, { ...base, note: 'б' }), [], 'текстовете се пазят и двата');
});
test('белезите за изтрито изтичат след 180 дни; внос с време от бъдещето не побеждава', () => {
  const now = 1_800_000_000_000, e = makeEntry({ recipe: 'kozunak', titles: {} }, now), old = newId();
  assert.deepEqual(Object.keys(remove({ v: 1, entries: [e], gone: { [old]: now - GONE_KEEP_MS - 1 } }, e.id, now).gone), [e.id]);
  const file = JSON.stringify(makeFile([{ ...e, updated: now + 400 * 86400e3 }], [], now)), p = parseFile(file, now).entries[0];
  assert.equal(p.updated, e.created); assert.equal(planImport([e], [p]).same, 1);
});
