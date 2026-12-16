// Модулни тестове на смяната на заглавната рецепта (чиста логика, с подаден часовник – без чакане на 30 минути).
// Пускане: node --test tests/hero-rotation.test.mjs   (Node ≥ 22.18 зарежда .ts без флагове)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_ROTATION_INTERVAL_MINUTES, HERO_ROTATION_INTERVAL_MS, slotAt, nextBoundary, indexForSlot, orderIds, pickForTime,
  validateManifest, validateEntry, isRecipeHref, isAssetUrl, srcsetOf, catalogVersionOf, HERO_MANIFEST_SCHEMA, heroAlt, isSafePhotoName,
} from '../src/lib/hero-rotation.ts';

const MIN = 60_000;
const at = (iso) => Date.parse(iso);
const entry = (id, extra = {}) => ({
  id,
  illustrative: true,
  bg: { title: `Рецепта ${id}`, href: `/bg/recepti/${id}/`, alt: `Снимка ${id}` },
  en: { title: `Recipe ${id}`, href: `/en/recipes/${id}/`, alt: `Photo ${id}` },
  image: { width: 1120, height: 1400, widths: [480, 800, 1120], avif: [480, 800, 1120].map((w) => `/_astro/${id}.h${w}.avif`), webp: [480, 800, 1120].map((w) => `/_astro/${id}.h${w}.webp`) },
  ...extra,
});
const manifestOf = (ids, extra = {}) => {
  const recipes = orderIds(ids).map((id) => entry(id));
  return { schemaVersion: HERO_MANIFEST_SCHEMA, catalogVersion: catalogVersionOf(recipes), generatedAt: '2026-12-15T00:00:00.000Z', intervalMs: HERO_ROTATION_INTERVAL_MS, count: recipes.length, sizes: '100vw', recipes, ...extra };
};
const ids = (n, p = 'r') => Array.from({ length: n }, (_, i) => `${p}-${String(i).padStart(5, '0')}`);

test('интервалът е точно 30 минути и е на едно място', () => {
  assert.equal(HERO_ROTATION_INTERVAL_MINUTES, 30);
  assert.equal(HERO_ROTATION_INTERVAL_MS, 1_800_000);
});

test('интервалите са по абсолютно UTC време: граници в :00 и :30', () => {
  assert.equal(slotAt(at('2026-12-15T10:00:00Z')), slotAt(at('2026-12-15T10:29:59.999Z')));
  assert.equal(slotAt(at('2026-12-15T10:30:00Z')), slotAt(at('2026-12-15T10:00:00Z')) + 1);
  assert.equal(nextBoundary(at('2026-12-15T10:17:00Z')), at('2026-12-15T10:30:00Z'));
  assert.equal(nextBoundary(at('2026-12-15T10:30:00Z')), at('2026-12-15T11:00:00Z'));
  assert.equal(nextBoundary(at('2026-12-15T10:29:59.999Z')), at('2026-12-15T10:30:00Z'));
  // Посетител, влязъл в 10:17, вижда рецептата на интервала 10:00–10:29
  assert.equal(slotAt(at('2026-12-15T10:17:00Z')), slotAt(at('2026-12-15T10:00:00Z')));
});

test('лятно часово време и часови зони не влияят (UTC)', () => {
  // 29.03.2026: в София 03:00 → 04:00; в UTC времето тече равномерно
  const a = at('2026-03-29T00:59:59Z'), b = at('2026-03-29T01:00:00Z');
  assert.equal(slotAt(b) - slotAt(a), 1);
  assert.equal(slotAt(at('2026-12-15T12:00:00+02:00')), slotAt(at('2026-12-15T10:00:00Z')));
});

test('редът 10:00 A, 10:29:59 A, 10:30 B, 10:59:59 B, 11:00 C', () => {
  const list = orderIds(ids(7));
  const p = (iso) => pickForTime(list, at(iso));
  const A = p('2026-12-15T10:00:00Z'), B = p('2026-12-15T10:30:00Z'), C = p('2026-12-15T11:00:00Z');
  assert.equal(p('2026-12-15T10:29:59Z'), A);
  assert.equal(p('2026-12-15T10:59:59Z'), B);
  assert.notEqual(A, B); assert.notEqual(B, C); assert.notEqual(A, C);
});

test('индекс: първа и последна позиция, отрицателни интервали, празен списък', () => {
  assert.equal(indexForSlot(0, 5), 0);
  assert.equal(indexForSlot(4, 5), 4);
  assert.equal(indexForSlot(5, 5), 0);
  assert.equal(indexForSlot(-1, 5), 4);
  assert.equal(indexForSlot(3, 0), -1);
  assert.equal(pickForTime([], Date.now()), undefined);
});

test('една рецепта: винаги същата', () => {
  for (let k = 0; k < 10; k++) assert.equal(pickForTime(['only'], k * HERO_ROTATION_INTERVAL_MS), 'only');
});

test('постоянна подредба: не зависи от входния ред, махат се дубликати', () => {
  const a = orderIds(['c', 'a', 'b', 'd']);
  assert.deepEqual(orderIds(['d', 'b', 'a', 'c']), a);
  assert.deepEqual(orderIds(['a', 'a', 'b', 'c', 'd']), a);
  assert.deepEqual(new Set(a), new Set(['a', 'b', 'c', 'd']));
});

for (const n of [2, 100, 419, 1000, 5000]) {
  test(`пълен цикъл: ${n} рецепти – всяка точно веднъж, без две поредни еднакви`, () => {
    const list = orderIds(ids(n));
    assert.equal(list.length, n);
    const start = slotAt(at('2026-12-15T10:00:00Z'));
    const seen = new Map();
    let prev;
    for (let s = start; s < start + n; s++) {
      const r = list[indexForSlot(s, n)];
      seen.set(r, (seen.get(r) ?? 0) + 1);
      assert.notEqual(r, prev);
      prev = r;
    }
    assert.equal(seen.size, n);
    assert.ok([...seen.values()].every((c) => c === 1));
    // и при прехода към следващия цикъл
    assert.notEqual(list[indexForSlot(start + n - 1, n)], list[indexForSlot(start + n, n)]);
  });
}

test('същото време → същата рецепта (повторно отваряне, нов раздел, смяна на езика)', () => {
  const m = validateManifest(manifestOf(ids(50))).manifest;
  const t = at('2026-12-15T10:17:00Z');
  const a = pickForTime(m.recipes, t), b = pickForTime(m.recipes, t + 5 * MIN);
  assert.equal(a.id, b.id);
  assert.equal(a.bg.href, `/bg/recepti/${a.id}/`);
  assert.equal(a.en.href, `/en/recipes/${a.id}/`);
});

test('промяна на часовника: пресмята се от текущото време, без натрупване', () => {
  const list = orderIds(ids(10));
  const t = at('2026-12-15T10:10:00Z');
  assert.equal(pickForTime(list, t + 3 * HERO_ROTATION_INTERVAL_MS), list[indexForSlot(slotAt(t) + 3, 10)]);
  assert.equal(pickForTime(list, t - 2 * HERO_ROTATION_INTERVAL_MS), list[indexForSlot(slotAt(t) - 2, 10)]);
});

test('добавяне и махане на рецепти: новият набор е пак пълен цикъл, махнатата не се избира', () => {
  const before = orderIds(ids(20));
  const after = orderIds([...ids(20).filter((x) => x !== before[3]), 'new-one']);
  assert.equal(after.length, 20);
  assert.ok(!after.includes(before[3]));
  assert.ok(after.includes('new-one'));
  for (let s = 0; s < 20; s++) assert.notEqual(after[indexForSlot(s, 20)], before[3]);
});

test('проверка на списъка: валиден', () => {
  const r = validateManifest(manifestOf(ids(3)));
  assert.equal(r.ok, true);
  assert.equal(r.manifest.recipes.length, 3);
  assert.equal(r.dropped, 0);
});

test('проверка на списъка: отхвърля непозната версия, лош интервал, не-обект, повтарящ се идентификатор', () => {
  assert.equal(validateManifest(null).ok, false);
  assert.equal(validateManifest([]).ok, false);
  assert.equal(validateManifest('x').ok, false);
  assert.deepEqual(validateManifest(manifestOf(ids(2), { schemaVersion: 2 })), { ok: false, reason: 'unsupported-schema' });
  assert.deepEqual(validateManifest(manifestOf(ids(2), { intervalMs: 5 })), { ok: false, reason: 'bad-interval' });
  assert.deepEqual(validateManifest({ ...manifestOf([]), recipes: 'x' }), { ok: false, reason: 'bad-recipes' });
  const m = manifestOf(['a', 'b']);
  m.recipes.push(entry('a'));
  assert.deepEqual(validateManifest(m), { ok: false, reason: 'duplicate-id' });
});

test('проверка на запис: липсващ превод, липсваща снимка, опасни адреси', () => {
  assert.ok(validateEntry(entry('ok')));
  assert.equal(validateEntry({ ...entry('x'), en: undefined }), null); // без превод
  assert.equal(validateEntry({ ...entry('x'), en: { ...entry('x').en, title: '  ' } }), null);
  assert.equal(validateEntry({ ...entry('x'), image: undefined }), null); // без снимка
  assert.equal(validateEntry({ ...entry('x'), image: { ...entry('x').image, avif: [] } }), null);
  const bad = [
    'https://evil.example/x.webp', '//evil.example/_astro/x.webp', '/_astro/../secret.webp', 'javascript:alert(1)',
    '/src/content/recipes/x/photos/orig.webp', '/_astro/x.jpg', '/_astro/x.webp?x=1', '/_astro/a b.webp',
  ];
  for (const u of bad) {
    assert.equal(isAssetUrl(u, 'webp'), false, u);
    const e = entry('x');
    e.image.webp[0] = u;
    assert.equal(validateEntry(e), null, u);
  }
  for (const h of ['https://evil.example/bg/recepti/x/', '//evil/bg/recepti/x/', '/bg/recepti/y/', '/bg/recepti/x', 'javascript:alert(1)', '/en/recipes/x/']) {
    assert.equal(isRecipeHref(h, 'bg', 'x'), false, h);
  }
  assert.equal(isRecipeHref('/bg/recepti/x/', 'bg', 'x'), true);
  assert.equal(validateEntry({ ...entry('Bad_ID') }), null);
});

test('неизправен запис се пропуска (еднакво за всички), останалите остават', () => {
  const m = manifestOf(['a', 'b', 'c']);
  m.recipes[1] = { ...m.recipes[1], bg: { ...m.recipes[1].bg, href: 'https://evil.example/' } };
  const r = validateManifest(m);
  assert.equal(r.ok, true);
  assert.equal(r.dropped, 1);
  assert.equal(r.manifest.recipes.length, 2);
});

test('заглавията остават текст (HTML не се тълкува тук; в браузъра се ползва textContent)', () => {
  const e = entry('x');
  e.bg.title = '<img src=x onerror=alert(1)>';
  assert.equal(validateEntry(e).bg.title, '<img src=x onerror=alert(1)>');
});

test('празно или прекалено дълго описание не изхвърля рецептата (ползва се заглавието)', () => {
  for (const alt of ['', '   ', undefined, 'я'.repeat(5000)]) {
    assert.equal(heroAlt(alt, 'Заглавие'), 'Заглавие');
    const e = entry('x');
    e.en.alt = heroAlt(alt, e.en.title);
    assert.ok(validateEntry(e));
  }
  assert.equal(heroAlt('Готово ястие', 'Заглавие'), 'Готово ястие');
  assert.equal(isSafePhotoName('03-gotovo-yastie.webp'), true);
  for (const f of ['снимка.webp', 'a b.webp', '../x.webp', '']) assert.equal(isSafePhotoName(f), false, f);
});

test('srcset се сглобява от успоредните списъци', () => {
  assert.equal(srcsetOf(['/_astro/a.webp', '/_astro/b.webp'], [480, 800]), '/_astro/a.webp 480w, /_astro/b.webp 800w');
});

test('48 поредни граници: всяка смяна е в точния момент и към следващата рецепта', () => {
  const list = orderIds(ids(30));
  let t = at('2026-12-15T00:00:00Z');
  let prev = pickForTime(list, t);
  for (let k = 0; k < 48; k++) {
    const b = nextBoundary(t);
    assert.equal(pickForTime(list, b - 1), prev);
    const next = pickForTime(list, b);
    assert.notEqual(next, prev);
    assert.equal(list.indexOf(next), (list.indexOf(prev) + 1) % list.length);
    prev = next; t = b;
  }
});

test('видът ястие минава проверката; невалиден или липсващ вид не спира рецептата', () => {
  assert.equal(validateEntry({ ...entry('a'), type: 'osnovni-yastiya' }).type, 'osnovni-yastiya');
  for (const type of [undefined, 5, 'Основни', '../x', '"><img>']) { const e = validateEntry({ ...entry('a'), type }); assert.ok(e); assert.equal('type' in e, false); }
});
