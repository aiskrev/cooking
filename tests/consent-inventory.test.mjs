// Списъкът на бисквитките срещу кода: node --test tests/consent-inventory.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { inventory, retired } from '../src/lib/consent/inventory.ts';
import { activeServices, buildSetup, checkServices, services, setup } from '../src/lib/consent/registry.ts';
import { fixtureServices } from '../src/lib/consent/fixture.ts';
import { CONSENT_KEY, NOTICE_KEY, nameMatches, RETIRED_LOCAL_KEYS } from '../src/lib/consent/state.ts';

const root = path.join(import.meta.dirname, '..');
const files = (dir, re) => fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir), { recursive: true }).map((f) => path.join(root, dir, f)).filter((f) => re.test(f) && !/node_modules|[\\/]test[\\/]|content[\\/]recipes/.test(f) && fs.statSync(f).isFile()) : [];
const code = [...files('src', /\.(ts|astro|mjs|js)$/), ...files('cms', /\.(mjs|js)$/)].filter((f) => !/consent[\\/](fixture|inventory)\.ts$/.test(f)).map((f) => [path.relative(root, f).replaceAll('\\', '/'), fs.readFileSync(f, 'utf8')]);
const known = (kind, name) => inventory.some((i) => i.kind === kind && nameMatches(i.name, name));

test('днес няма незадължителни услуги: режимът е „известие“', () => { assert.equal(services.length, 0); assert.equal(setup.mode, 'notice'); assert.deepEqual(setup.client.list, []); });

test('всеки запис в браузъра, който кодът прави, е описан', () => {
  // константи с имена на ключове; нова константа трябва да се добави и тук, и в списъка
  const consts = { NOTICE_KEY, CONSENT_KEY, FAV: 'favorites', key: 'favorites-synced:1', DRAFT_KEY: 'acs-draft:x', PREF: 'acs-recipes-prefs', "'acs-restore:' + DRAFT_KEY": 'acs-restore:x' };
  let n = 0;
  for (const [f, s] of code) for (const m of s.matchAll(/(localStorage|sessionStorage)\.setItem\(\s*('[^']+'(?=\s*,)|[^,]+),/g)) {
    const raw = m[2].trim(); n++;
    if (f === 'src/scripts/keep.ts') continue; // общият запис: имената се проверяват при извикването му
    if (f === 'cms/public/gallery.js' && raw === 'k') { for (const k of ['acs-gal-size', 'acs-gal-fit']) assert.ok(s.includes(k) && known('localStorage', k)); continue; }
    const name = /^'[^']+'$/.test(raw) ? raw.slice(1, -1) : consts[raw];
    assert.ok(name, `${f}: непознат ключ ${raw}`); assert.ok(known(m[1], name), `${f}: „${name}“ (${m[1]}) липсва в inventory.ts`);
  }
  // личните функции пишат през src/scripts/keep.ts: keepSet('име', подключ, …); подключът прави името „име:*“
  for (const [f, s] of code) for (const m of s.matchAll(/(?<!function )\bkeepSet\(\s*([^,]+),\s*([^,]+),/g)) {
    n++; const name = /^'[a-z0-9-]+'$/.exec(m[1].trim())?.[0].slice(1, -1);
    assert.ok(name, `${f}: името в keepSet трябва да е изписано (${m[1]})`);
    assert.ok(known('localStorage', m[2].trim() === 'undefined' ? name : `${name}:x`), `${f}: „${name}“ липсва в inventory.ts`);
  }
  assert.ok(n >= 14, `намерени са само ${n} записа`);
});
test('всяка бисквитка, която кодът задава, е описана', () => {
  const consts = { 'SESSION_COOKIE(secure)': '__Host-rsid', 'MEMBER_COOKIE(secure)': '__Host-msid' };
  const found = code.flatMap(([f, s]) => [...s.matchAll(/(?<!function )\bsetCookie\(c, ([^,]+),/g)].map((m) => [f, m[1].replace(/^'|'$/g, '')]));
  assert.deepEqual([...new Set(found.map(([, n]) => consts[n] ?? n))].sort(), ['__Host-msid', '__Host-rsid', 'mstate', 'rdev', 'rlc']);
  for (const [f, n] of found) assert.ok(known('cookie', consts[n] ?? n), `${f}: ${n}`);
  // document.cookie се пише само при чистене на незадължителни бисквитки
  for (const [f, s] of code) if (/document\.cookie\s*=/.test(s)) assert.equal(f, 'src/lib/consent/manager.ts');
});
test('няма други начини за съхранение или проследяване', () => {
  for (const [f, s] of code) assert.ok(!/serviceWorker\.register|caches\.open|sendBeacon|googletagmanager|google-analytics|connect\.facebook|doubleclick|hotjar|clarity\.ms/.test(s), f);
});
// IndexedDB е позволено само за снимките в личния дневник; всяка отворена база трябва да е описана
test('IndexedDB: само описаните бази, само на едно място', () => {
  for (const [f, s] of code) if (/indexedDB\s*\./.test(s)) {
    assert.equal(f, 'src/scripts/diary-photos.ts', f);
    const names = [...s.matchAll(/indexedDB\.open\(\s*'([^']+)'/g)].map((m) => m[1]);
    assert.equal(names.length, s.match(/indexedDB\s*\./g).length, `${f}: името на базата трябва да е изписано`);
    for (const name of names) assert.ok(known('indexedDB', name), `${f}: „${name}“ липсва в inventory.ts`);
  }
});
test('премахнатите записи не се създават и се изтриват', () => {
  for (const r of retired) assert.ok(!known(r.kind, r.name), r.name);
  assert.deepEqual(retired.filter((r) => r.kind === 'localStorage').map((r) => r.name).sort(), [...RETIRED_LOCAL_KEYS].sort());
  assert.ok(code.find(([f]) => f === 'cms/app.mjs')[1].includes("deleteCookie(c, 'rguest'"));
});
test('описанията са пълни на двата езика и английските са без кирилица', () => {
  for (const i of [...inventory, ...fixtureServices.flatMap((s) => s.storage)]) for (const f of ['provider', 'purpose', 'duration', 'when']) {
    assert.ok(i[f].bg.trim() && i[f].en.trim(), `${i.name}.${f}`); assert.ok(!/[Ѐ-ӿ]/.test(i[f].en), `${i.name}.${f}`);
  }
  assert.equal(new Set(inventory.map((i) => i.kind + i.name)).size, inventory.length);
});
test('тестовите услуги са невъзможни за истински адрес', () => {
  assert.deepEqual(activeServices({}), []);
  assert.deepEqual(activeServices({ SITE_URL: 'https://recipes.ai-commercestudio.com' }), []);
  for (const SITE_URL of ['https://recipes.ai-commercestudio.com', 'http://localhost.example.com', 'не-е-адрес']) assert.throws(() => activeServices({ CONSENT_FIXTURE: '1', SITE_URL }));
  assert.equal(activeServices({ CONSENT_FIXTURE: '1', SITE_URL: 'http://localhost:8080' }), fixtureServices);
});
test('с услуги: показват се само техните категории; отпечатъкът се мени с услугите', () => {
  const s = buildSetup(fixtureServices);
  assert.equal(s.mode, 'consent'); assert.deepEqual(s.categories, ['analytics', 'marketing', 'external-media']);
  assert.notEqual(buildSetup(fixtureServices.slice(0, 1)).client.services, s.client.services);
  assert.equal(buildSetup(fixtureServices).client.services, s.client.services);
});
test('грешна услуга спира сглобяването', () => {
  const [a] = fixtureServices;
  const item = (name, kind = 'cookie') => ({ ...a.storage[0], name, kind });
  const bad = [
    { ...a, id: 'Лошо' }, { ...a, category: 'necessary' }, { ...a, category: 'other' }, { ...a, provider: { bg: 'x', en: '' } },
    { ...a, scripts: ['http://example.com/x.js'] }, { ...a, scripts: ['//example.com/x.js'] }, { ...a, scripts: ['javascript:alert(1)'] }, { ...a, scripts: ['data:text/javascript,1'] },
    { ...a, storage: [{ ...a.storage[0], category: 'marketing' }] },
    ...['__Host-msid', 'mstate', '__Host-*', '*', 'm*', ''].map((n) => ({ ...a, storage: [item(n)] })),
    ...['favorites', 'shopping-list', 'shop*', 'favorites-synced:7', 'theme', CONSENT_KEY].map((n) => ({ ...a, storage: [item(n, 'localStorage')] })),
  ];
  for (const s of bad) assert.throws(() => checkServices([s]), JSON.stringify(s).slice(0, 90));
  assert.throws(() => checkServices([a, a])); assert.doesNotThrow(() => checkServices(fixtureServices));
});
test('docs/COOKIE-INVENTORY.md е по текущия списък', async () => {
  const doc = path.join(root, 'docs/COOKIE-INVENTORY.md');
  if (!fs.existsSync(doc)) return; // документацията не влиза в образа за сървъра
  const { render } = await import('../scripts/cookie-inventory.mjs');
  assert.equal(fs.readFileSync(doc, 'utf8').replaceAll('\r\n', '\n'), render(), 'пуснете node scripts/cookie-inventory.mjs');
});
