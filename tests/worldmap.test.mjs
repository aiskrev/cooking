// „Кулинарна карта на света“ (F11): таблицата кухня ↔ държава/регион, геометрията и чистата логика.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { centerOn, clampBox, matches, MAX_ZOOM, nearest, parseState, placeOf, toQuery, zoomBy } from '../src/lib/worldmap/core.ts';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const places = read('src/lib/worldmap/places.json'), geo = read('public/geo/world.json');
const codes = new Map(geo.countries.filter((c) => c.c).map((c) => [c.c, c]));

test('всяка посочена държава я има в геометрията, с маркер и същата част от света', () => {
  const used = [...Object.values(places.cuisines).flatMap((p) => p.countries ?? []), ...Object.values(places.regions).flatMap((r) => r.countries)];
  assert.ok(used.length > 40);
  for (const c of used) { const g = codes.get(c); assert.ok(g?.d.startsWith('M') && Number.isFinite(g.x), c); assert.equal(places.parts[c], g.part, c); }
  for (const [id, p] of Object.entries(places.cuisines)) assert.ok(!p.region !== !p.countries && (!p.region || places.regions[p.region]), id);
});

test('един запис за всеки код на държава', () => {
  assert.equal(geo.countries.filter((c) => c.c).length, codes.size);
});

test('малките острови и държави са в геометрията и са отбелязани', () => {
  for (const c of ['SG', 'JM', 'LB']) assert.equal(codes.get(c)?.small, 1, c);
});

test('геометрията е малка, с посочен източник и лиценз, и не стига до Антарктида', () => {
  assert.ok(fs.statSync(new URL('../public/geo/world.json', import.meta.url)).size < 200_000);
  assert.equal(geo.meta.license, 'public domain'); assert.match(geo.meta.source, /Natural Earth/); assert.match(geo.meta.retrieved, /^\d{4}-\d\d-\d\d$/); assert.match(geo.meta.sha256, /^[0-9a-f]{64}$/);
});

test('държава, кухня и културен регион са различни неща', () => {
  assert.deepEqual(placeOf(places, 'french'), { kind: 'country', countries: ['FR'], region: null, parts: ['europe'] });
  assert.deepEqual(placeOf(places, 'scandinavian'), { kind: 'region', countries: ['DK', 'NO', 'SE'], region: 'scandinavia', parts: ['europe'] });
  assert.deepEqual(placeOf(places, 'asian'), { kind: 'region', countries: [], region: 'asia', parts: ['asia'] });
  // непозната кухня (добавена после от администрацията) и имена от прототипа не получават държава
  for (const id of ['mediterranean', 'middle-eastern', 'toString', '__proto__']) assert.deepEqual(placeOf(places, id), { kind: 'unplaced', countries: [], region: null, parts: [] }, id);
});

test('кухня с повече от една държава и държава с повече от една кухня', () => {
  const p = { cuisines: { a: { countries: ['AA', 'BB'] }, b: { countries: ['AA'] } }, regions: {}, parts: { AA: 'europe', BB: 'asia' } };
  assert.deepEqual(placeOf(p, 'a').parts, ['europe', 'asia']);
  assert.deepEqual(Object.keys(p.cuisines).filter((id) => placeOf(p, id).countries.includes('AA')), ['a', 'b']);
});

test('адресът пази избора и филтрите; чужди стойности се отхвърлят', () => {
  const s = { cuisine: 'french', q: 'фре', part: 'europe', kind: 'country' };
  assert.deepEqual(parseState(toQuery(s)), s);
  assert.equal(toQuery(parseState('')), '');
  assert.deepEqual(parseState('?cuisine=<x>&part=mars&kind=other&q=' + 'а'.repeat(200)), { cuisine: '', q: 'а'.repeat(60), part: '', kind: '' });
});

test('търсене по кухня или държава и нулев резултат', () => {
  const item = { text: 'Френска Франция France', parts: 'europe', kind: 'country' };
  for (const q of ['фран', 'FRANCE', 'френска франция']) assert.ok(matches(item, parseState(`?q=${encodeURIComponent(q)}`)), q);
  assert.equal(matches(item, parseState('?q=япония')), false);
  assert.equal(matches(item, parseState('?part=asia')), false);
  assert.equal(matches(item, parseState('?kind=region')), false);
});

test('увеличаването остава в картата и има таван', () => {
  const full = { x: 0, y: 15, w: 1000, h: 390 };
  assert.deepEqual(zoomBy(full, 0.5, full), full);
  const z = zoomBy(full, 1000, full); assert.equal(z.w, 1000 / MAX_ZOOM);
  const edge = centerOn(z, -500, -500, full); assert.deepEqual([edge.x, edge.y], [0, 15]);
  const out = clampBox({ x: 990, y: 400, w: 200, h: 78 }, full); assert.ok(out.x + out.w <= 1000 && out.y + out.h <= 405);
});

test('докосване близо до малък остров го уцелва, далеч – не', () => {
  const pts = [{ code: 'A', x: 10, y: 10 }, { code: 'B', x: 30, y: 10 }];
  assert.equal(nearest(pts, 14, 12, 8).code, 'A'); assert.equal(nearest(pts, 27, 10, 8).code, 'B'); assert.equal(nearest(pts, 100, 100, 8), null);
});

test('проверката на качеството казва коя кухня е само в списъка', async () => {
  const { checks } = await import('../scripts/quality/extensions/worldmap.mjs');
  const reg = { cuisines: [{ id: 'french', bg: 'Френска', status: 'active', visible: true }, { id: 'mediterranean', bg: 'Средиземноморска', status: 'active', visible: true }, { id: 'thai', bg: 'Тайландска', status: 'active', visible: true }], assignments: { a: ['french', 'mediterranean'] } };
  const found = [], ctx = { appDir: new URL('..', import.meta.url).pathname, json: () => reg, published: () => [{ slug: 'a' }] };
  assert.deepEqual(checks[0].run(ctx, (x) => found.push(x)), { checked: 2 });
  assert.deepEqual(found.map((f) => [f.code, f.locus]), [['worldmap-unplaced', 'mediterranean']]);
});
