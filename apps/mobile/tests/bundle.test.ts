// Вграденият каталог трябва да минава през същата проверка, с която приложението го чете при първо отваряне.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseDetail, parseIndex, parseManifest } from '../src/core/contract.ts';
import { homeAt } from '../src/core/home.ts';
import { parseLink } from '../src/core/links.ts';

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

test('връзки: всяка публикувана рецепта и всяка нейна стъпка на двата езика', () => {
  const pack = JSON.parse(fs.readFileSync(new URL('../assets/catalog/catalog.pack', import.meta.url), 'utf8'));
  const host = 'recipes.ai-commercestudio.com', hosts = [host]; let pages = 0, steps = 0;
  for (const l of ['bg', 'en'] as const) for (const r of pack.indexes[l].recipes) {
    const url = `https://${host}${r.url}`, want = { locale: l, id: r.id }; pages++;
    assert.deepEqual(parseLink(url, hosts), want);
    assert.deepEqual(parseLink(url.slice(0, -1), hosts), want, 'без последна черта');
    assert.deepEqual(parseLink(`${url}?utm_source=x&y=1`, hosts), want, 'с параметри');
    for (const s of JSON.parse(pack.details[l][r.id]).steps) { steps++; assert.deepEqual(parseLink(`${url}#stapka-${s.n}`, hosts), { ...want, step: s.n }); }
    assert.deepEqual(parseLink(`${url}?a=1#stapka-1`, hosts), { ...want, step: 1 });
    for (const f of ['#stapka-', '#stapka-0', '#stapka-x', '#stapka-1000', '#produkti', '#']) assert.deepEqual(parseLink(url + f, hosts), want, f);
  }
  assert.ok(pages > 1000 && steps > pages, `${pages} адреса, ${steps} стъпки`);
  console.log(`връзки: ${pages} адреса и ${steps} стъпки`);
});
