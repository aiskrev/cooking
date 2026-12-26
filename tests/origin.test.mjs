// Произход и статус: отпечатък на същественото, проба, разлика кадър/текст, нищо вътрешно към страницата. node --test tests/origin.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PARTS, changedParts, emptyOrigin, parseOrigin, photoDiffIndexes, sentences, splitContext, splitTips, trialMarks, trialState } from '../src/lib/origin/index.ts';
import { tOrigin } from '../src/i18n/features/origin.ts';

const root = path.join(import.meta.dirname, '..');
const YAML = createRequire(fs.existsSync('/app/package.json') ? '/app/package.json' : import.meta.url)('yaml');
const dir = [path.join(root, 'src/content/recipes'), '/c/recipes'].find((d) => fs.existsSync(path.join(d, 'mekitsi')));
const read = (slug, lang = 'bg') => { const f = path.join(dir, slug, lang === 'bg' ? 'index.md' : 'index.en.md'); return fs.existsSync(f) ? YAML.parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]) : null; };
const all = dir ? fs.readdirSync(dir).filter((s) => fs.existsSync(path.join(dir, s, 'index.md'))) : [];
// измислена рецепта само за теста
const base = { servings: 4, technique: 'Бавно печене – 160 °C.', temperature: '160 °C', ingredients: [{ title: 'За месото', items: [{ name: 'агнешко', amount: 1.5, unit: 'кг', note: 'с кост' }, 'сол на вкус'] }],
  steps: [{ title: 'Печене', text: 'Печете „бавно“ 90 минути.', time: 90, photo: 'a.webp' }, { text: 'Оставете да почине.' }] };
const w = (patch) => ({ ...structuredClone(base), ...patch });
const m0 = trialMarks(base);

test('отпечатък: всяка съществена промяна се познава поотделно', () => {
  const cases = { ingredients: [w({ ingredients: [{ items: [{ name: 'агнешко', amount: 1.2, unit: 'кг', note: 'с кост' }, 'сол на вкус'] }] }), w({ ingredients: [{ items: [{ name: 'агнешко', amount: 1.5, unit: 'г', note: 'с кост' }, 'сол на вкус'] }] }), w({ ingredients: [{ items: [{ name: 'телешко', amount: 1.5, unit: 'кг', note: 'с кост' }, 'сол на вкус'] }] }), w({ ingredients: [{ items: [{ name: 'агнешко', amount: 1.5, unit: 'кг', note: 'с кост' }] }] })],
    servings: [w({ servings: 6 })], steps: [w({ steps: [{ text: 'Печете „бавно“ 60 минути.', time: 90 }, { text: 'Оставете да почине.' }] }), w({ steps: [{ text: 'Печете „бавно“ 90 минути.', time: 60 }, { text: 'Оставете да почине.' }] }), w({ steps: [...base.steps].reverse() })],
    heat: [w({ temperature: '180 °C' }), w({ technique: 'Задушаване.' }), w({ technique: undefined })] };
  assert.deepEqual(Object.keys(cases), [...PARTS]);
  for (const [part, list] of Object.entries(cases)) for (const d of list) { const m = trialMarks(d); assert.notEqual(m.rev, m0.rev); assert.deepEqual(changedParts(m0.parts, m.parts), [part]); }
});
test('отпечатък: заглавия, снимки, тирета, кавички и интервали не са промяна в готвенето', () => {
  const same = w({ title: 'Друго', tips: ['x'], technique: 'Бавно печене - 160 °C', ingredients: [{ title: 'Месо', items: [{ name: '  Агнешко ', amount: 1.5, unit: 'кг', note: 'с кост', scale: true }, 'Сол на вкус.'] }],
    steps: [{ title: 'Ново име', text: 'Печете "бавно"  90 минути', time: 90, photo: 'b.webp', cue: 'златисто' }, { text: 'Оставете да почине.' }] });
  assert.equal(trialMarks(same).rev, m0.rev);
  assert.notEqual(trialMarks(w({ ingredients: [{ items: [{ name: 'мляко 1,5%', amount: 1 }] }] })).rev, trialMarks(w({ ingredients: [{ items: [{ name: 'мляко 15%', amount: 1 }] }] })).rev, 'запетаята в число е съществена');
});
test('проба: без запис, по сегашния текст, уточнена, за повторна проба', () => {
  const t = { on: '2026-02-03', servings: 4, rev: m0.rev }, changed = trialMarks(w({ servings: 6, temperature: '180 °C' }));
  assert.deepEqual(trialState(undefined, m0), { kind: 'none' });
  assert.equal(trialState(t, m0).kind, 'current'); assert.equal(trialState({ ...t, edited: true }, m0).kind, 'edited');
  const s = trialState(t, changed); assert.equal(s.kind, 'stale'); assert.deepEqual(s.changed, ['servings', 'heat']);
  assert.equal(trialState({ ...t, edited: true }, changed).kind, 'stale');
});
test('публичният файл: повредени записи се прескачат, непознати (вътрешни) полета не минават', () => {
  for (const v of [null, 1, 'x', [], {}, { version: 2, trials: {} }, { version: 1, trials: [], photos: 'x' }]) assert.deepEqual(parseOrigin(v), emptyOrigin());
  const good = { on: '2026-02-03', servings: 4, rev: m0.rev };
  const o = parseOrigin({ version: 1, trials: { a: { ...good, basis: 'вътрешно', by: 'x@example.invalid' }, b: { ...good, on: '2026-02-31' }, c: { ...good, rev: 'x' }, d: { ...good, servings: '4' }, e: null },
    photos: { a: [{ file: 'a.webp', bg: 'бг', en: 'en', by: 'x@example.invalid' }, { file: 'b.webp', bg: '', en: 'en' }, 5], b: 'x' } });
  assert.deepEqual(o, { version: 1, trials: { a: good }, photos: { a: [{ file: 'a.webp', bg: 'бг', en: 'en' }] } });
});
test('бележката „context“: при друг брой изречения в превода нищо не се губи', () => {
  const bg = 'Рецептата е написана редакционно по снимките. Скумрията трябва да е замразена. Снимките са илюстративни (генерирани с изкуствен интелект).';
  const en = 'The recipe was written from the photos. The mackerel must be frozen first. The photos are illustrative (AI-generated).';
  assert.deepEqual(splitContext(en, bg), { origin: ['The recipe was written from the photos.'], diffs: [], photos: ['The photos are illustrative (AI-generated).'], rest: ['The mackerel must be frozen first.'], sourced: false });
  assert.deepEqual(splitContext('One sentence only.', bg).rest, ['One sentence only.']);
  assert.deepEqual(splitContext(undefined, undefined).rest, []);
});
test('текстовете: същите ключове, без кирилица в английските, без награди и чужда сертификация', () => {
  const { bg, en } = tOrigin.dict;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(bg).sort());
  for (const [k, v] of Object.entries(en)) { assert.ok(v.trim() && !/[Ѐ-ӿ]/.test(v), k); assert.deepEqual((v.match(/\{\w+\}/g) ?? []).sort(), (bg[k].match(/\{\w+\}/g) ?? []).sort(), k); }
  for (const v of [...Object.values(bg), ...Object.values(en)]) assert.ok(!/мишлен|michelin|звезд|\bstar|наград|award|сертифи|certif|одобрен|approved|гарантир|guarante/i.test(v), v);
  assert.match(bg['text.verified'], /не означава, че сме я сготвили/);
});
test('страницата не чете вътрешни полета; мобилният експорт не ползва разделените съвети', () => {
  const src = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of ['src/lib/origin/index.ts', 'src/lib/origin/view.ts', 'src/components/AboutRecipe.astro']) assert.ok(!/basis|cooked_by|created_by|provenance|translator|sourceHash|sourceName/.test(src(f)), f);
  assert.ok(!/origin\//.test(src('src/lib/mobile-export.ts')));
  assert.ok(!/new Date\(\)|Date\.now/.test(src('src/lib/origin/view.ts') + src('src/components/AboutRecipe.astro')), 'денят на сглобяване не е дата на редакция');
});

// ---------- Истинското съдържание ----------
const DIFFS = { 'aguachile-verde-s-hrupkava-tostada': 1, 'karnitas-s-portokal-i-salsa-verde': 1, 'sopa-de-lima-s-bistar-bulyon-i-habanero': 1, 'barbakoa-de-kordero-s-ancho-i-agave': 0, 'tamales-de-elote-s-pile': 0 };
test('петте мексикански рецепти: статус, превод и разлика кадър/текст на двата езика', { skip: !dir }, () => {
  for (const [slug, n] of Object.entries(DIFFS)) {
    const bg = read(slug), en = read(slug, 'en'); assert.ok(bg && en, slug);
    assert.equal(bg.status, 'review', slug); assert.equal(bg.review, true); assert.equal(bg.illustrative, true); assert.equal(en.translation.status, 'published'); assert.equal(en.translation.reviewed ?? false, false);
    const a = splitTips(bg.tips ?? [], bg.tips ?? []), b = splitTips(en.tips ?? [], bg.tips ?? []);
    assert.equal(a.diffs.length, n, slug); assert.equal(b.diffs.length, n, slug);
    if (n) { assert.match(b.diffs[0], /photos/i); assert.ok(!/[Ѐ-ӿ]/.test(b.diffs[0])); }
    assert.equal(a.tips.length + a.diffs.length, (bg.tips ?? []).length, 'нито един съвет не се губи');
  }
});
test('целият каталог: бележките за снимки се намират на двата езика; контекстът се разпределя без загуба', { skip: all.length < 500 && 'иска пълното съдържание' }, () => {
  let diffs = 0, sourced = 0;
  for (const slug of all) {
    const bg = read(slug), en = read(slug, 'en');
    const at = photoDiffIndexes(bg.tips ?? []); diffs += at.length;
    if (en) for (const x of splitTips(en.tips ?? [], bg.tips ?? []).diffs) assert.match(x, /photo|picture/i, slug);
    for (const [i, x] of (bg.tips ?? []).entries()) if (/^(На|Снимките).*снимк.*(показват|различават)|^На снимките/i.test(x)) assert.ok(at.includes(i), `${slug}: ${x}`);
    for (const d of [bg, en].filter(Boolean)) { const c = splitContext(d.context, bg.context); sourced += c.sourced; assert.equal([...c.origin, ...c.diffs, ...c.photos, ...c.rest].length, sentences(d.context).length, slug);
      for (const x of c.rest) assert.ok(!/^(Рецептата е написана|Рецептата е разработена)/.test(x), `${slug}: ${x}`); }
    // бележките за безопасност остават видими в края на страницата
    for (const s of sentences(bg.context)) if (/бременни|имунен|замразен|сурови/i.test(s)) assert.ok(splitContext(bg.context, bg.context).rest.includes(s), `${slug}: ${s}`);
  }
  assert.ok(diffs >= 20, `разлики: ${diffs}`); assert.ok(sourced > 100, `с посочен източник: ${sourced}`);
});
