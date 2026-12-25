// Каталогът за мобилното приложение ползва същите подборки като началната страница. Пускане: node --test tests/mobile-export.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const site = read('src/views/HomePage.astro'), app = read('src/lib/mobile-export.ts');
const filter = (src, name) => src.match(new RegExp(`const ${name} = recipes\\.filter\\(\\(r\\) => (.+)\\);`))?.[1];

test('традиционните рецепти: едно и също условие в сайта и в каталога', () => {
  const a = filter(site, 'tradPool'), b = filter(app, 'pool');
  assert.ok(a && b);
  assert.equal(b.replace('!rest.', '!tradRest.'), a);
});
test('експортът изброява полетата си и не вади вътрешни данни', () => {
  for (const x of ['sourceHash', 'provenance', 'translator', 'JSON.stringify(r)', '...r.data', '...r.bg']) assert.ok(!app.includes(x), x);
});
