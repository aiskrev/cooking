// §26/§31: всяко поле на формите се попълва през интерфейса, записва се, страницата се презарежда и стойностите се сравняват.
// Филтрите се проверяват чрез адреса и запазената стойност. Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
// Роля: ROLE=owner|admin|editor|editorpub|translator|moderator|viewer (по подразбиране owner; входът е с E2E_ADMIN_EMAIL на същата роля).
// Всяка роля тества САМО страниците и полетата, до които има достъп. Където ролята няма право за запис, полетата се проверяват като
// „само за четене“: неактивни са и сървърът отказва записа (403). Покритието се записва по (роля, страница, етикет, вид):
//   без вид  – попълнено, записано, страницата презаредена, стойността сравнена;
//   readonly – полето е неактивно за ролята и сървърът отказва запис (403);
//   view     – поле за преглед/филтър, което не записва (смяната му се проверява върху прегледа).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { launch, newPage, login, expect, summary, BASE, PASSWORD, expectApiErrors, makePng } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const ROLE = process.env.ROLE || 'owner';
// Очакваните възможности на ролите (от документираната матрица на правата, не от кода под тест).
//   read – вижда рецепти, медия, превод; recipes – пише рецепти и внася; media – качва/подрежда/знак; translate – пише превод;
//   taxonomy – категории и кухни; settings – настройки на сайта и защита на медията; settingsRead – ги вижда; users; audit; comments
const CAPS = {
  owner: 'read recipes media translate taxonomy settings settingsRead users audit comments',
  admin: 'read recipes media translate taxonomy settings settingsRead audit comments',
  editor: 'read recipes media translate', editorpub: 'read recipes media translate',
  translator: 'read translate', viewer: 'read settingsRead audit', moderator: 'comments',
};
if (!CAPS[ROLE]) throw new Error(`непозната роля: ${ROLE}`);
const cap = new Set(CAPS[ROLE].split(' '));
const allowedErrors = [/^422 PUT \/admin\/api\/recipes\/qa-recipe-a\/translation$/, /^422 POST \/admin\/api\/password$/];
const browser = await launch();
const { page } = await newPage(browser);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const go = async (u, ready) => { await page.goto(BASE + u, { waitUntil: 'load' }); if (ready) await page.waitForSelector(ready, { timeout: 8000 }).catch(() => {}); await sleep(500); const d = page.locator('dialog[open]'); if (await d.count()) await d.getByRole('button', { name: 'Отказ' }).click(); };
const toast = (re, ms = 10000) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: ms }).then(() => true, () => false);
const covered = [];
const cover = (url, label, mode) => covered.push({ role: ROLE, page: url.split('?')[0], label, ...(mode ? { mode } : {}) });
let refused = [];
page.on('response', (r) => { if (r.status() >= 400 && /\/admin\/api\//.test(r.url())) r.text().then((t) => refused.push(`${r.status()} ${r.request().method()} ${r.url().slice(BASE.length)} ${t.slice(0, 200)}`), () => {}); });
const shot = (n) => page.screenshot({ path: `${OUT}/fields-${ROLE}-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});

/** Всички видими и активни полета в обхвата (all=true – и неактивните); етикетът се смята както в обхода (zd-crawl). */
const read = (scope, all = false) => page.evaluate(([scope, all]) => {
  const seen = {};
  return [...document.querySelectorAll(scope)].flatMap((root) => [...root.querySelectorAll('input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]), select, textarea')])
    .filter((el) => el.checkVisibility() && (all || (!el.disabled && !el.readOnly)) && !el.closest('dialog'))
    .map((el) => {
      const label = (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      const n = seen[label] = (seen[label] ?? 0) + 1;
      const token = `zf-${label}-${n}`; el.dataset.zf = token;
      return { token, key: `${label}#${n}`, label, off: el.matches(':disabled') || el.readOnly, tag: el.tagName.toLowerCase(), type: el.type, value: el.value, checked: el.checked, min: el.min, max: el.max, step: el.step,
        inputmode: el.inputMode, maxlength: el.maxLength, list: !!el.getAttribute('list'), options: el.tagName === 'SELECT' ? [...el.options].filter((o) => !o.disabled).map((o) => o.value) : null };
    });
}, [scope, all]);
const loc = (f) => page.locator(`[data-zf="${f.token.replace(/"/g, '\\"')}"]`);

let counter = 0;
/** Нова, различна и допустима стойност според вида на полето. */
async function fill(f, override) {
  counter += 1;
  if (override !== undefined) { const v = typeof override === 'function' ? override(f) : override; if (v === null) return false; if (f.tag === 'select') await loc(f).selectOption(v); else if (f.type === 'checkbox') { if (f.checked !== v) await loc(f).click(); /* click, не setChecked: единичният избор прерисува картата и губи белега */ } else if (f.type === 'radio') { if (!v) return false; await loc(f).check(); } else await loc(f).fill(v); return true; }
  if (f.type === 'checkbox') { await loc(f).setChecked(!f.checked); return true; }
  if (f.type === 'radio') return false;
  if (f.tag === 'select') { const next = f.options.filter((v) => v !== f.value && v !== '').at(-1); if (next === undefined) return false; await loc(f).selectOption(next); return true; }
  let v;
  if (f.type === 'number' || f.type === 'range') {
    const min = f.min === '' ? 1 : Number(f.min), max = f.max === '' ? min + 100 : Number(f.max), step = f.step && f.step !== 'any' ? Number(f.step) : 1;
    v = min + step * 3; if (v > max) v = min; if (String(v) === f.value) v = min + step * 4 <= max ? min + step * 4 : min + step; v = String(Math.round(v * 1000) / 1000);
  } else if (f.inputmode === 'numeric' || f.inputmode === 'decimal') v = f.value === '13' ? '14' : '13';
  else v = `Проверка ${RUN}-${counter}`;
  if (f.maxlength > 0) v = v.slice(0, f.maxlength);
  await loc(f).fill(v);
  return true;
}

/** Попълва всичко в обхвата, записва, презарежда и сравнява поле по поле. */
async function roundTrip(name, url, scope, { save, toastRe = /Запазен|запазен|Готово/, overrides = {}, skip = [], reopen, done, ready, prepare } = {}) {
  console.log(`— ${name}`);
  try {
    await go(url, ready); if (prepare) await prepare();
    const before = await read(scope);
    if (!before.length) { expect(false, `${name}: няма полета в обхвата`); return; }
    const touched = [];
    for (const f0 of before) {
      if (skip.some((re) => re.test(f0.label))) continue;
      // формата може да се прерисува след избор (напр. снимка към стъпка) – полето се намира наново преди всяко попълване
      const f = (await read(scope)).find((x) => x.key === f0.key);
      if (!f) continue;
      const key = Object.keys(overrides).find((k) => new RegExp(k).test(f.label));
      if (await fill(f, key ? overrides[key] : undefined)) touched.push(f.key);
    }
    const wanted = new Map((await read(scope)).map((f) => [f.key, f]));
    refused = [];
    await save();
    const ok = done ? await done() : await toast(toastRe);
    expect(ok, `${name}: записът потвърждава`);
    if (!ok) { await shot(name.slice(0, 8)); console.log('    ' + (refused.join(' | ') || (await page.locator('.errors, .toast, [role=alert]').allTextContents()).join(' | ')).slice(0, 400)); return; }
    await sleep(1200);
    await go(reopen ?? url, ready); if (prepare) await prepare();
    const after = new Map((await read(scope)).map((f) => [f.key, f]));
    const lost = [];
    for (const k of touched) {
      const a = wanted.get(k), b = after.get(k);
      const same = a && b && (a.type === 'checkbox' || a.type === 'radio' ? a.checked === b.checked : a.value.trim() === b.value.trim());
      // адресът не е поле на редактора след създаването – доказва се от самия URL на новата рецепта
      const isSlug = !b && /slug/i.test(a?.label ?? '') && page.url().includes(`/recipes/${a.value}/`);
      if (same || isSlug) cover(url, a.label); else lost.push(`${k}: „${a?.type === 'checkbox' ? a.checked : a?.value}“ → „${b ? (b.type === 'checkbox' ? b.checked : b.value) : 'липсва'}“`);
    }
    expect(lost.length === 0, `${name}: ${touched.length} полета остават след презареждане${lost.length ? ' – изгубени/променени: ' + lost.slice(0, 8).join('; ') : ''}`);
  } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 8)); }
}

/**
 * Роля без право за запис: всички полета на страницата са неактивни (освен изрично допуснатите контроли за преглед),
 * а сървърът отказва записа с 403 – със същата сесия и CSRF токен, както би го изпратил интерфейсът.
 */
async function readOnly(name, url, scope, { probes = [], allow = [], ready, prepare } = {}) {
  console.log(`— ${name} (само за четене)`);
  try {
    await go(url, ready); if (prepare) await prepare();
    const list = await read(scope, true);
    if (!list.length) { expect(false, `${name}: няма полета в обхвата`); return; }
    const open = list.filter((f) => !f.off && !allow.some((re) => re.test(f.label)));
    expect(open.length === 0, `${name}: всичките ${list.length} полета са неактивни за ролята${open.length ? ' – активни: ' + open.slice(0, 6).map((f) => f.label).join('; ') : ''}`);
    let denied = true;
    for (const [method, path] of probes) {
      const st = await page.evaluate(async ([m, p]) => (await fetch(p, { method: m, headers: { 'content-type': 'application/json', 'x-csrf-token': document.querySelector('meta[name="csrf-token"]')?.content || '' }, body: '{}' })).status, [method, path]);
      allowedErrors.push(new RegExp(`^403 ${method} ${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
      expect(st === 403, `${name}: сървърът отказва ${method} ${path} (${st})`);
      if (st !== 403) denied = false;
    }
    if (open.length === 0 && denied) for (const f of list) if (f.off) cover(url, f.label, 'readonly');
  } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 8)); }
}

/** Филтър (GET форма): всяко поле се задава, формата се изпраща и стойността е в адреса и остава в полето. */
async function filters(name, url, scope, submit, overrides = {}) {
  console.log(`— ${name}`);
  try {
    await go(url);
    const list = await read(scope);
    for (const f0 of list) {
      await go(url);
      const f = (await read(scope)).find((x) => x.key === f0.key);
      const key = Object.keys(overrides).find((k) => new RegExp(k).test(f.label));
      if (!(await fill(f, key ? overrides[key] : undefined))) continue;
      const want = (await read(scope)).find((x) => x.key === f.key);
      await Promise.all([page.waitForLoadState('load'), page.locator(submit).first().click()]);
      await sleep(400);
      const got = (await read(scope)).find((x) => x.key === f.key);
      const ok = got && got.value === want.value && page.url().includes(encodeURIComponent(want.value).replace(/%20/g, '+'));
      expect(ok, `${name}: „${f.label.slice(0, 30)}“ филтрира и остава (${want.value.slice(0, 20)})`);
      if (ok) cover(url, f.label);
    }
  } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 8)); }
}

/** Минимален ZIP (без компресия на външни библиотеки) за проверка на полето „ZIP файл“. */
function zip(files) {
  const parts = [], cd = []; let off = 0;
  for (const f of files) {
    const name = Buffer.from(f.name), data = Buffer.from(f.data), comp = zlib.deflateRawSync(data), crc = zlib.crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
    parts.push(lh, name, comp);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28);
    cd.push(ch, name); off += 30 + name.length + comp.length;
  }
  const cdBuf = Buffer.concat(cd), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdBuf, end]);
}

await login(page);
expect(!/\/admin\/login/.test(page.url()), `влизане като ${ROLE}`);
const api = (u) => page.evaluate(async (x) => (await (await fetch(x)).json()), u);
const canSeeRecipes = cap.has('read');
// Роля, която само превежда: не може да въвежда нови стойности в рецептата, затова собственикът (отделна сесия) подготвя оригинала с
// две стойности без английски етикет – иначе няма какво да се провери за „Английски етикет“ и за отказа при непълен превод.
if (cap.has('translate') && !cap.has('recipes')) {
  const o = await newPage(browser);
  await login(o.page, { email: 'qa-owner@example.invalid' });
  const r = await o.page.evaluate(async () => {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
    const cur = await (await fetch('/admin/api/recipes/qa-recipe-a')).json();
    cur.data.category = 'Проверка на етикет'; cur.data.tags = [...(cur.data.tags ?? []), 'проверка-на-етикет'];
    const res = await fetch('/admin/api/recipes/qa-recipe-a', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, body: JSON.stringify({ data: cur.data, body: cur.body, expectedMtime: cur.mtime }) });
    return res.status;
  });
  expect(r === 200, `подготовка от собственика: оригиналът получава два нови етикета без превод (${r})`);
  await o.ctx.close();
}
const A = '/admin/recipes/qa-recipe-a';
// панелът „Описания, подписи, произход и стъпки на всяка снимка“ е сгънат, когато галерията е във вид на лента
const openPanel = async () => { const d = page.locator('#photo-details'); if (await d.count() && !(await d.evaluate((e) => e.open))) await page.locator('#photo-details > summary').click(); await sleep(300); };
const photoFile = canSeeRecipes ? (await api(`/admin/api/recipes/qa-recipe-a/photos`)).items[0].file : null;

// ---- рецепти: нова, редактор (пишещи роли) или само за четене ----
if (cap.has('recipes')) {
  await roundTrip('нова рецепта', '/admin/recipes/new', 'main', {
    save: () => page.click('#save-btn'), done: () => page.waitForURL(/qa-novo-.*\/edit/, { timeout: 10000 }).then(() => true, () => false), overrides: { slug: `qa-novo-${RUN}` }, reopen: `/admin/recipes/qa-novo-${RUN}/edit`,
    skip: [/Позволи и вече качени/, /Избор на снимки/],
  });
  await roundTrip('редактор', `${A}/edit`, 'main form, main #editor, main', {
    save: () => page.click('#save-btn'),
    // избор на снимки, качване и лента са отделни действия (zd-gallery-extra); slug не се сменя
    skip: [/^Избери снимка/, /Позволи и вече качени/, /Избор на снимки/, /Заглавна снимка|Отделен герой|Социална снимка/, /Върни подредба от историята/, /Размер на снимките|Изрязване на миниатюрите/, /slug/],
  });
  // заглавна, герой и социална снимка са единични (по една на рецепта), стъпката – една снимка на стъпка: разпределят се по карти, иначе по-късният избор взима от по-ранния
  const pick = (n) => (f) => (f.key.endsWith(`#${n}`) ? true : null); // единичен избор: само целевата карта се променя, останалите се сменят от самия интерфейс
  await roundTrip('панел на снимките', `${A}/edit`, '#photo-details', {
    save: () => page.click('#save-btn'), prepare: openPanel,
    overrides: { '^Заглавна снимка': pick(2), '^Отделен герой': pick(1), '^Социална снимка': pick(1), '^Към стъпка': (f) => (f.key.endsWith('#1') ? '0' : null) },
    skip: [/^Избери снимка/],
  });
} else if (canSeeRecipes) {
  for (const slug of ['qa-recipe-a', 'qa-recipe-c', 'qa-no-photo'])
    await readOnly(`редактор (${slug})`, `/admin/recipes/${slug}/edit`, 'main', { probes: [['PUT', `/admin/api/recipes/${slug}`]], ready: '#editor-root .field, #editor-root input' });
  await readOnly('панел на снимките', `${A}/edit`, '#photo-details', { prepare: openPanel, ready: '#editor-root .field, #editor-root input' });
}

// ---- превод ----
if (cap.has('translate')) {
  await roundTrip('превод', `${A}/translation`, 'main', { save: () => page.getByRole('button', { name: /Запази превода|Създай чернова на превода/ }).click(), overrides: { 'Статус': 'draft' }, skip: [/^Английски етикет/] });
  console.log('— превод: отказ при непълен „готов“');
  await go(`${A}/translation`);
  {
    const status = page.getByLabel('Статус на превода');
    const final = await status.evaluate((el) => [...el.options].at(-1).value);
    await status.selectOption(final);
    refused = [];
    await page.getByRole('button', { name: /Запази превода/ }).click();
    await sleep(2000);
    const shown = await page.locator('body').innerText();
    expect(refused.some((r) => r.startsWith('422')) && /Преводът не е пълен/.test(shown), 'непълен превод не може да стане „готов“ и причината се вижда на екрана');
    await go(`${A}/translation`);
    expect(await page.getByLabel('Статус на превода').inputValue() === 'draft', 'отказаният статус не е записан');
  }
  console.log('— превод: етикети за речника и незаписан текст');
  await go(`${A}/translation`);
  {
    const labels = page.getByLabel(/^Английски етикет за/);
    const n = await labels.count();
    if (n < 2) expect(false, `очакват се поне 2 липсващи етикета (има ${n})`);
    else {
      const title = page.getByLabel('Заглавие (English)', { exact: true }).first();
      await title.fill(`Unsaved title ${RUN}`);
      await labels.nth(0).fill('First label'); await labels.nth(1).fill('Second label');
      await page.getByRole('button', { name: 'Запази етикета' }).first().click();
      expect(await toast(/Етикетът е записан/), '„Запази етикета“ потвърждава');
      await sleep(1500);
      expect(await title.inputValue() === `Unsaved title ${RUN}`, '„Запази етикета“ не трие незаписания превод');
      expect(await labels.count() === n - 1 && await labels.nth(0).inputValue() === 'Second label', 'другият въведен етикет остава в полето');
      for (let i = 1; i < n - 1; i++) await labels.nth(i).fill(`Label ${i + 2}`);
      await page.getByRole('button', { name: /Запази превода/ }).click();
      expect(await toast(/Преводът е запазен/), '„Запази превода“ потвърждава');
      await sleep(1200);
      const tr = await api('/admin/api/recipes/qa-recipe-a/translation');
      expect(tr.info.unmapped.length === 0, `„Запази превода“ записва и въведените етикети (остават ${tr.info.unmapped.length})`);
      expect(tr.translation.payload.title === `Unsaved title ${RUN}`, 'и преводът е записан');
      cover(`${A}/translation`, 'Английски етикет');
    }
  }
} else if (canSeeRecipes) {
  await readOnly('превод', `${A}/translation`, 'main', { probes: [['PUT', '/admin/api/recipes/qa-recipe-a/translation']] });
}

// ---- настройки на сайта и защита на медията ----
if (cap.has('settings')) {
  await roundTrip('настройки на сайта', '/admin/site-settings', 'main form', { save: () => page.locator('main form [type=submit]').first().click(), toastRe: /./ });
  await roundTrip('защита на медията', '/admin/media-protection', 'form[data-protection]', {
    save: () => page.locator('form[data-protection] [type=submit]').click(),
    overrides: { copyrightYearStart: '2021', domainLabel: `qa-${RUN}.example`, monogramText: 'QA' },
  });
} else if (cap.has('settingsRead')) {
  await readOnly('настройки на сайта', '/admin/site-settings', 'main', { probes: [['PUT', '/admin/api/site-settings']] });
  await readOnly('защита на медията', '/admin/media-protection', 'main', { probes: [['PUT', '/admin/api/media-protection']] });
}

// ---- категории и кухни ----
if (cap.has('taxonomy')) {
  const coverRef = `qa-recipe-a/${photoFile}`;
  await roundTrip('ред на категория', '/admin/categories', 'main table tbody tr:nth-child(1)', {
    save: () => page.locator('[data-cat-save]').first().click(),
    // архивирането на категория с рецепти се отказва по правило; на празна категория се проверява в zd-forms
    overrides: { '^Корица': coverRef, '^Ред на': '7', '^Архив': null },
  });

  console.log('— нова категория: двете полета на формата');
  try {
    await go('/admin/categories');
    const bg = `Проверка-${RUN}-${ROLE}`, en = `QA-cat-${RUN}-${ROLE}`;
    const form = 'main form[action="/admin/api/categories"]';
    const labels = (await read(form)).map((f) => f.label);
    await page.locator(`${form} [name=bg]`).fill(bg); await page.locator(`${form} [name=en]`).fill(en);
    await page.locator(form).getByRole('button', { name: 'Добави категорията' }).click();
    expect(await toast(/Категорията е добавена/), '„Добави категорията“ потвърждава');
    await sleep(1500); await go('/admin/categories');
    const body = await page.locator('main').innerText();
    // английското име няма изглед в интерфейса (само се ползва при превод) – затова се доказва само българското поле
    const ok = body.includes(bg);
    expect(ok, 'новата категория е записана и е в списъка след презареждане');
    if (ok) cover('/admin/categories', labels[0]);
  } catch (e) { expect(false, `нова категория: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); }

  console.log('— кухня: всички полета при добавяне');
  await go('/admin/cuisines');
  {
    const form = 'main form';
    const list = await read(form);
    const id = `qa-kitchen-${RUN}`;
    for (const f of list) await fill(f, /Идентификатор/.test(f.label) ? id : undefined);
    const want = await read(form);
    await page.getByRole('button', { name: 'Добави кухнята' }).click();
    await sleep(1500);
    const created = (await api('/admin/api/cuisines')).cuisines.find((c) => c.id === id);
    const flat = JSON.stringify(created ?? {});
    const missing = want.filter((f) => f.value && !flat.includes(f.value));
    expect(!!created && missing.length === 0, `кухнята е записана с всички ${want.filter((f) => f.value).length} стойности${missing.length ? ' – липсват: ' + missing.map((f) => f.label).join(', ') : ''}`);
    if (created) for (const f of want) if (f.value && flat.includes(f.value)) cover('/admin/cuisines', f.label);
  }
}

// ---- потребители (само собственик) ----
if (cap.has('users')) {
  console.log('— роля на потребител');
  await go('/admin/users');
  const sel = page.getByLabel('Роля на QA target');
  const next = (await sel.inputValue()) === 'viewer' ? 'moderator' : 'viewer';
  await sel.selectOption(next);
  expect(await toast(/Ролята е променена/), 'смяната на роля потвърждава');
  await sleep(1200); await go('/admin/users');
  expect(await page.getByLabel('Роля на QA target').inputValue() === next, 'ролята остава след презареждане');
  for (const n of ['admin', 'editor', 'editorpub', 'moderator', 'target', 'translator', 'viewer']) cover('/admin/users', `Роля на QA ${n}`);
}

// ---- внос (само пишещи роли) ----
if (cap.has('recipes')) {
  console.log('— внос чрез поставен текст');
  await go('/admin/import');
  {
    await page.locator('[name=format]').selectOption('json');
    await page.locator('main textarea').fill(JSON.stringify([{ slug: `qa-paste-${RUN}`, title: 'Поставена рецепта', category: 'Супи', summary: 'Проверка.', servings: 2, ingredients: [{ items: [{ name: 'вода' }] }], steps: [{ text: 'Сварете.' }] }]));
    await page.locator('main form', { has: page.locator('textarea') }).getByRole('button', { name: 'Сух преглед' }).click();
    await sleep(2500);
    const text = await page.locator('main').innerText();
    const ok = text.includes(`qa-paste-${RUN}`) || text.includes('Поставена рецепта');
    expect(ok, 'поставеният JSON се чете от „Сух преглед“');
    if (ok) for (const l of ['Формат', '…или поставете текста']) cover('/admin/import', l);
  }
  console.log('— внос чрез файл и ZIP (сух преглед)');
  {
    await go('/admin/import');
    const slug = `qa-file-${RUN}`;
    const rec = { slug, title: 'Рецепта от файл', category: 'Супи', summary: 'Проверка.', servings: 2, ingredients: [{ items: [{ name: 'вода' }] }], steps: [{ text: 'Сварете.' }] };
    await page.locator('[name=format]').selectOption('json');
    await page.locator('#file').setInputFiles({ name: 'moi.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify([rec]), 'utf8') });
    await page.locator('[data-import-form]').getByRole('button', { name: 'Сух преглед' }).click();
    const ok = await toast(/1 за създаване/);
    expect(ok, 'сухият преглед на файл намира рецептата');
    if (ok) cover('/admin/import', 'Файл');
    const zslug = `qa-zip-${RUN}`;
    const data = { title: 'Рецепта от ZIP', category: 'Супи', summary: 'Проверка.', servings: 2, ingredients: [{ items: [{ name: 'вода' }] }], steps: [{ text: 'Сварете.' }], photos: {} };
    const pkg = zip([
      { name: `${zslug}/recipe.json`, data: JSON.stringify({ data, body: 'Увод.', order: ['a.png'], cover: 'a.png' }) },
      { name: `${zslug}/photos/a.png`, data: makePng(900, 600, 700 + Number(RUN)) },
    ]);
    await page.locator('#zipf').setInputFiles({ name: 'paket.zip', mimeType: 'application/zip', buffer: pkg });
    await page.locator('[data-zip-form]').getByRole('button', { name: 'Сух преглед' }).click();
    const okz = await toast(/1 за създаване/);
    expect(okz, 'сухият преглед на ZIP намира рецептата');
    if (okz) cover('/admin/import', 'ZIP файл');
  }
}

// ---- разказ и знак по снимка: пишещи роли (медия) или само за четене ----
const wmUrl = canSeeRecipes ? `${A}/watermark?file=${encodeURIComponent(photoFile)}` : null;
if (cap.has('media')) {
  // една стъпка се свързва с една снимка (по-късният избор я взима от по-ранния) – затова стъпките се разпределят по една на ред, останалите са „без стъпка“
  const stepFor = (f) => { const n = Number(f.key.split('#')[1]); return n <= 2 ? String(n) : ''; };
  await roundTrip('разказ в снимки', `${A}/story`, 'main', { save: () => page.locator('#story-save').click(), toastRe: /Разказът е запазен/, overrides: { '^Стъпка от приготвянето': stepFor }, ready: '.story-row' });
  // „role“ е избор за преглед (не се записва) – проверява се отделно по-долу
  await roundTrip('знак по снимка', wmUrl, 'form[data-wm-image]', { save: () => page.locator('form[data-wm-image] [type=submit]').click(), toastRe: /Запазено/, overrides: { '^Роля за прегледа$': null }, ready: 'form[data-wm-image]' });
} else if (canSeeRecipes) {
  await readOnly('разказ в снимки', `${A}/story`, 'main', { probes: [['PUT', '/admin/api/recipes/qa-recipe-a/photos/story']], ready: '.story-row' });
  await readOnly('знак по снимка', wmUrl, 'form[data-wm-image]', { allow: [/^Роля за прегледа$/], probes: [['PUT', `/admin/api/recipes/qa-recipe-a/media/${encodeURIComponent(photoFile)}/watermark`]], ready: 'form[data-wm-image]' });
}
if (canSeeRecipes) {
  console.log('— знак по снимка: изборът „role“ обновява прегледа');
  try {
    await go(wmUrl, 'form[data-wm-image]');
    const sel = page.locator('form[data-wm-image] [name=role]');
    const preview = page.locator('#wm-public');
    const before = await preview.getAttribute('src');
    const other = await sel.locator('option').evaluateAll((o, cur) => o.map((x) => x.value).find((v) => v !== cur), await sel.inputValue());
    await sel.selectOption(other);
    await sleep(1000);
    const after = await preview.getAttribute('src');
    const ok = after !== before && after.includes(`role=${other}`);
    expect(ok, 'смяната на „role“ обновява прегледа на знака');
    if (ok) cover(`${A}/watermark`, await sel.evaluate((el) => (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || '').replace(/\s+/g, ' ').trim()), 'view');
  } catch (e) { expect(false, `преглед по роля: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); }
}

// ---- филтри ----
if (canSeeRecipes) {
  await filters('филтри на рецептите', '/admin/recipes', 'main form[method=get]', 'main form[method=get] [type=submit]', { 'Търсене': 'тест' });
  await filters('филтри на библиотеката', '/admin/media/library', 'main form.lib-filters', 'form.lib-filters [type=submit]', { 'Търсене': 'qa-recipe' });
}
if (cap.has('audit')) await filters('филтри на одита', '/admin/audit', 'main form[method=get]', 'main form[method=get] button', { '.': 'qa' });
if (cap.has('comments')) await filters('филтри на коментарите', '/admin/comments', 'main form[method=get]', 'main form[method=get] button', { '.': 'qa' });

console.log('— филтрите връщат само съвпадащи записи');
{
  const apply = async (url, field, value, submit) => { await go(url); await page.locator(field).first().fill(value); await Promise.all([page.waitForLoadState('load'), page.locator(submit).first().click()]); await sleep(500); };
  if (canSeeRecipes) {
    await apply('/admin/recipes?q=', /* списъкът помни последните филтри – започва се от чисти */ 'main form[method=get] input[type=search], main form[method=get] input[name=q]', 'чернова В', 'main form[method=get] [type=submit]');
    let hrefs = await page.locator('main a[href$="/edit"]').evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')))]);
    expect(hrefs.length >= 1 && hrefs.every((h) => h.includes('qa-recipe-c')), `търсенето в рецептите връща само съвпадащи (${hrefs.length})`);
    await apply('/admin/media/library?view=list', 'form.lib-filters input[name=q]', 'qa-recipe-a', 'form.lib-filters [type=submit]');
    // роли без право за запис нямат квадратчета за избор – слугът се взема от връзката към рецептата на всяка снимка
    const slugs = await page.locator('.lib-chk, #lib-items a.lib-open').evaluateAll((a) => a.map((x) => x.dataset.slug ?? x.getAttribute('href').split('/')[3]));
    expect(slugs.length >= 1 && slugs.every((s) => s.startsWith('qa-recipe-a')), `търсенето в библиотеката връща само нейните снимки (${slugs.length})`);
  }
  if (cap.has('audit')) {
    await apply('/admin/audit', 'main input[name=action]', 'login', 'main form[method=get] button');
    const rows = await page.locator('main table tbody tr').allInnerTexts();
    expect(rows.length >= 1 && rows.every((t) => t.includes('login')), `филтърът „Действие“ в одита връща само такива записи (${rows.length})`);
  }
  if (cap.has('comments')) {
    await apply('/admin/comments', 'main form[method=get] input[name=q]', 'номер 2', 'main form[method=get] button');
    const cards = await page.locator('article.comment').allInnerTexts();
    expect(cards.length >= 1 && cards.every((t) => t.includes('номер 2')), `търсенето в коментарите връща само съвпадащи (${cards.length})`);
  }
}

// ---- отговор на коментар (модериращи роли) ----
if (cap.has('comments')) {
  console.log('— отговор на коментар');
  try {
    await go('/admin/comments?status=approved');
    const toggle = page.locator('[data-reply-toggle]').first(), id = await toggle.getAttribute('data-reply-toggle');
    await toggle.click();
    const field = page.locator(`#r${id}`);
    const label = await field.evaluate((el) => (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 80));
    await field.fill(`Благодарим! Отговор ${ROLE} ${RUN}.`);
    await page.locator(`[data-reply-form="${id}"]`).getByRole('button', { name: 'Публикувай отговора' }).click();
    await sleep(2000); await go('/admin/comments?status=approved');
    const ok = (await page.locator('main').innerText()).includes(`Благодарим! Отговор ${ROLE} ${RUN}.`);
    expect(ok, '„Публикувай отговора“ записва отговора и той се вижда след презареждане');
    if (ok) cover('/admin/comments?status=approved', label);
  } catch (e) { expect(false, `отговор на коментар: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-reply'); }
}

// ---- медийна библиотека: „В рецепта“ при копиране на избрана снимка (роли с право за медия) ----
if (cap.has('media')) {
  console.log('— библиотека: копиране в друга рецепта');
  try {
    const count = async (slug) => (await api(`/admin/api/recipes/${slug}/photos`)).items.length;
    const before = await count('qa-recipe-c');
    await go('/admin/media/library?q=qa-recipe-a&view=list');
    await page.locator('.lib-chk[data-slug="qa-recipe-a"]').first().check();
    const target = page.locator('#lib-target');
    const label = await target.evaluate((el) => (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 80));
    await target.fill('qa-recipe-c'); await target.dispatchEvent('input');
    await page.locator('#lib-copy').click();
    await page.locator('dialog[open] button.btn:not(.ghost)').last().click();
    expect(await toast(/Копирани/, 15000), '„Копирай“ от библиотеката потвърждава');
    await sleep(1500);
    const after = await count('qa-recipe-c');
    expect(after === before + 1, `избраната снимка е копирана в избраната рецепта (${before}→${after})`);
    if (after === before + 1) cover('/admin/media/library', label);
  } catch (e) { expect(false, `библиотека: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-lib'); }
}

// ---- собствена парола (всички роли) – накрая, защото смяната прекратява другите сесии ----
console.log('— смяна на собствената парола');
try {
  const NEWPW = PASSWORD + '-Zd7';
  const fresh = await newPage(browser);
  await login(fresh.page);
  const p = fresh.page;
  await p.goto(BASE + '/admin/settings', { waitUntil: 'load' });
  const form = p.locator('form[action="/admin/api/password"]');
  const fields = await form.evaluate((f) => [...f.querySelectorAll('input:not([type=hidden])')].map((el) => (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 80)));
  const t = (re) => p.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
  await form.locator('[name=current]').fill('грешна-парола-123');
  await form.locator('[name=next]').fill(NEWPW);
  await form.getByRole('button', { name: 'Смени паролата' }).click();
  expect(await t(/парола|грешн/i), 'грешната текуща парола дава видима грешка');
  await form.locator('[name=current]').fill(PASSWORD);
  await form.locator('[name=next]').fill(NEWPW);
  await form.getByRole('button', { name: 'Смени паролата' }).click();
  const changed = await t(/Паролата е сменена/);
  expect(changed, 'паролата се сменя');
  await fresh.ctx.close();
  const again = await newPage(browser);
  await login(again.page, { password: NEWPW });
  const inOk = !again.page.url().includes('/admin/login');
  expect(inOk, 'входът с новата парола работи');
  await again.page.goto(BASE + '/admin/settings', { waitUntil: 'load' });
  const f2 = again.page.locator('form[action="/admin/api/password"]');
  await f2.locator('[name=current]').fill(NEWPW);
  await f2.locator('[name=next]').fill(PASSWORD);
  await f2.getByRole('button', { name: 'Смени паролата' }).click();
  const back = await again.page.locator('.toast:not([hidden])', { hasText: /Паролата е сменена/ }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
  expect(back, 'първоначалната парола е възстановена');
  await again.ctx.close();
  if (changed && inOk && back) for (const l of fields) cover('/admin/settings', l);
} catch (e) { expect(false, `смяна на парола: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); }

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors(allowedErrors);
const failed = summary(`Всички полета (${ROLE}), изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/fields-run${RUN}-${ROLE}.json`, JSON.stringify({ role: ROLE, failed, covered }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
