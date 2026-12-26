// F13: проверката в контрола на качеството с умишлено дефектни временни копия (известен брой грешки) и чист набор.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checks } from '../scripts/quality/extensions/seasons.mjs';

function run(periods, sources, slugs, overrides = null) {
  const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seasons-q-'));
  fs.mkdirSync(path.join(appDir, 'src/lib/seasons'), { recursive: true });
  fs.writeFileSync(path.join(appDir, 'src/lib/seasons/periods.json'), JSON.stringify({ version: 1, sources, periods }));
  const out = [];
  checks[0].run({ appDir, published: () => slugs.map((slug) => ({ slug, bg: { tags: [] } })), photos: () => ['a.webp'], json: () => overrides }, (i) => out.push(i));
  fs.rmSync(appDir, { recursive: true, force: true });
  return out;
}
const P = (id, o = {}) => ({ id, start: { md: '01-01' }, end: { md: '01-02' }, priority: 1, tags: [], exclude: [], slugs: ['a', 'b', 'c'], fallback: ['a'], sources: ['s'], ...o });
const S = { s: { url: 'https://example.invalid/', checked: '2026-12-26' } };

test('чист набор: без проблеми', () => assert.deepEqual(run([P('winter')], S, ['a', 'b', 'c']), []));
test('празен период, липсващ адрес и източник без дата – точно тези проблеми, с уникални ключове', () => {
  const out = run([P('winter', { slugs: [], fallback: [] }), P('spring', { slugs: ['a', 'b', 'c', 'nyama'] })], { ...S, t: { url: 'https://example.invalid/' } }, ['a', 'b', 'c']);
  assert.deepEqual(out.map((i) => `${i.code}:${i.locus}`), ['season-empty:winter', 'season-missing-recipe:spring/nyama', 'season-source-undated:source/t']);
});
test('корекция с махната рецепта и резервна селекция', () => {
  const out = run([P('winter', { slugs: ['a'], fallback: ['b', 'c'] })], S, ['a', 'b', 'c'], { version: 1, periods: { winter: { add: ['x'] } } });
  assert.deepEqual(out.map((i) => i.code), ['season-fallback', 'season-missing-recipe']);
});
