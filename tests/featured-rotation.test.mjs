// Модулни тестове на смяната на „Подбрани рецепти“. Пускане: node --test tests/featured-rotation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURED_INTERVAL_MINUTES, FEATURED_VISIBLE, featuredWindow, featuredOrder, nextFeaturedChange } from '../src/lib/featured-rotation.ts';

const at = (iso) => Date.parse(iso);
const H = 3_600_000;

test('сменят се на 1 час, точно в началото на часа', () => {
  assert.equal(FEATURED_INTERVAL_MINUTES, 60);
  assert.deepEqual(featuredWindow(at('2026-12-15T10:00:00Z'), 30), featuredWindow(at('2026-12-15T10:59:59.999Z'), 30));
  assert.notDeepEqual(featuredWindow(at('2026-12-15T10:59:59Z'), 30), featuredWindow(at('2026-12-15T11:00:00Z'), 30));
  assert.equal(nextFeaturedChange(at('2026-12-15T10:17:00Z')), at('2026-12-15T11:00:00Z'));
});

test('винаги шест различни; съседните часове нямат общи карти при поне 12 рецепти', () => {
  for (const n of [12, 13, 29, 30, 31, 100]) for (let h = 0; h < 200; h++) {
    const a = featuredWindow(h * H, n), b = featuredWindow((h + 1) * H, n);
    assert.equal(new Set(a).size, FEATURED_VISIBLE);
    assert.ok(a.every((i) => i >= 0 && i < n));
    assert.equal(a.filter((i) => b.includes(i)).length, 0, `n=${n} h=${h}`);
  }
});

test('всички подбрани се показват (30 рецепти – за 5 часа)', () => {
  const seen = (n, hours) => new Set(Array.from({ length: hours }, (_, h) => featuredWindow(at('2026-12-15T00:00:00Z') + h * H, n)).flat()).size;
  assert.equal(seen(30, 5), 30);
  for (const n of [7, 8, 9, 13, 20, 31]) assert.equal(seen(n, n), n);
});

test('до шест рецепти – без смяна; без рецепти – празно', () => {
  assert.deepEqual(featuredWindow(0, 0), []);
  assert.deepEqual(featuredWindow(5 * H, 4), [0, 1, 2, 3]);
  assert.deepEqual(featuredWindow(5 * H, 6), [0, 1, 2, 3, 4, 5]);
});

test('редът не зависи от подредбата на файловете', () => {
  const ids = ['musaka', 'tarator', 'kapama', 'beef-wellington'];
  assert.deepEqual(featuredOrder(ids), featuredOrder([...ids].reverse()));
});
