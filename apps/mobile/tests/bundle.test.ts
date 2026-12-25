// Вграденият каталог трябва да минава през същата проверка, с която приложението го чете при първо отваряне.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseDetail, parseIndex, parseManifest } from '../src/core/contract.ts';
import { homeAt } from '../src/core/home.ts';

test('вграден каталог: договорът приема индексите и всички рецепти, а началният екран се попълва', () => {
  const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../assets/catalog/${f}`, import.meta.url), 'utf8'));
  const pack = read('catalog.pack'), version = read('version.json');
  const manifest = parseManifest(pack.manifest);
  assert.equal(version.releaseId, manifest.releaseId);
  for (const l of ['bg', 'en'] as const) {
    const index = parseIndex(pack.indexes[l], l, manifest.locales[l].count);
    for (const r of index.recipes) parseDetail(JSON.parse(pack.details[l][r.id]), r.id, l);
    const h = homeAt(index.home, index.recipes, Date.parse('2026-12-24T12:00:00Z'));
    assert.ok(h.hero && h.featured.length && h.traditional.length && h.christmas.length && h.types.length, l);
  }
});
