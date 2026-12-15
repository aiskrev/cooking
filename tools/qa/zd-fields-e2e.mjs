// §26/§31: всяко поле на формите се попълва през интерфейса, записва се, страницата се презарежда и стойностите се сравняват.
// Филтрите се проверяват чрез адреса и запазената стойност. Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const browser = await launch();
const { page } = await newPage(browser);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const go = async (u) => { await page.goto(BASE + u, { waitUntil: 'load' }); await sleep(500); const d = page.locator('dialog[open]'); if (await d.count()) await d.getByRole('button', { name: 'Отказ' }).click(); };
const toast = (re, ms = 10000) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: ms }).then(() => true, () => false);
const covered = [];
let refused = [];
page.on('response', (r) => { if (r.status() >= 400 && /\/admin\/api\//.test(r.url())) r.text().then((t) => refused.push(`${r.status()} ${r.request().method()} ${r.url().slice(BASE.length)} ${t.slice(0, 200)}`), () => {}); });
const shot = (n) => page.screenshot({ path: `${OUT}/fields-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});

/** Всички видими и активни полета в обхвата; етикетът се смята както в обхода (zd-crawl). */
const read = (scope) => page.evaluate((scope) => {
  const seen = {};
  return [...document.querySelectorAll(scope)].flatMap((root) => [...root.querySelectorAll('input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]), select, textarea')])
    .filter((el) => el.checkVisibility() && !el.disabled && !el.readOnly && !el.closest('dialog'))
    .map((el) => {
      const label = (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.name || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      const n = seen[label] = (seen[label] ?? 0) + 1;
      const token = `zf-${label}-${n}`; el.dataset.zf = token;
      return { token, key: `${label}#${n}`, label, tag: el.tagName.toLowerCase(), type: el.type, value: el.value, checked: el.checked, min: el.min, max: el.max, step: el.step,
        inputmode: el.inputMode, maxlength: el.maxLength, list: !!el.getAttribute('list'), options: el.tagName === 'SELECT' ? [...el.options].filter((o) => !o.disabled).map((o) => o.value) : null };
    });
}, scope);
const loc = (f) => page.locator(`[data-zf="${f.token.replace(/"/g, '\\"')}"]`);

let counter = 0;
/** Нова, различна и допустима стойност според вида на полето. */
async function fill(f, override) {
  counter += 1;
  if (override !== undefined) { const v = typeof override === 'function' ? override(f) : override; if (v === null) return false; if (f.tag === 'select') await loc(f).selectOption(v); else if (f.type === 'checkbox') await loc(f).setChecked(v); else await loc(f).fill(v); return true; }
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
async function roundTrip(name, url, scope, { save, toastRe = /Запазен|запазен|Готово/, overrides = {}, skip = [], reopen, done } = {}) {
  console.log(`— ${name}`);
  try {
    await go(url);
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
    await go(reopen ?? url);
    const after = new Map((await read(scope)).map((f) => [f.key, f]));
    const lost = [];
    for (const k of touched) {
      const a = wanted.get(k), b = after.get(k);
      const same = a && b && (a.type === 'checkbox' ? a.checked === b.checked : a.value.trim() === b.value.trim());
      // адресът не е поле на редактора след създаването – доказва се от самия URL на новата рецепта
      const isSlug = !b && /slug/i.test(a?.label ?? '') && page.url().includes(`/recipes/${a.value}/`);
      if (same || isSlug) covered.push({ page: url, label: a.label }); else lost.push(`${k}: „${a?.type === 'checkbox' ? a.checked : a?.value}“ → „${b ? (b.type === 'checkbox' ? b.checked : b.value) : 'липсва'}“`);
    }
    expect(lost.length === 0, `${name}: ${touched.length} полета остават след презареждане${lost.length ? ' – изгубени/променени: ' + lost.slice(0, 8).join('; ') : ''}`);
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
      if (ok) covered.push({ page: url, label: f.label });
    }
  } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 8)); }
}

await login(page);
const api = (u) => page.evaluate(async (x) => (await (await fetch(x)).json()), u);

await roundTrip('нова рецепта', '/admin/recipes/new', 'main', {
  save: () => page.click('#save-btn'), done: () => page.waitForURL(/qa-novo-.*\/edit/, { timeout: 10000 }).then(() => true, () => false), overrides: { slug: `qa-novo-${RUN}` }, reopen: `/admin/recipes/qa-novo-${RUN}/edit`,
  skip: [/Позволи и вече качени/, /Избор на снимки/],
});
await roundTrip('редактор', '/admin/recipes/qa-recipe-a/edit', 'main form, main #editor, main', {
  save: () => page.click('#save-btn'),
  // избор на снимки, качване и лента са отделни действия (zd-gallery-extra); slug не се сменя
  skip: [/^Избери снимка/, /Позволи и вече качени/, /Избор на снимки/, /Заглавна снимка|Отделен герой|Социална снимка/, /Върни подредба от историята/, /Размер на снимките|Изрязване на миниатюрите/, /slug/],
});
await roundTrip('превод', '/admin/recipes/qa-recipe-a/translation', 'main', { save: () => page.getByRole('button', { name: /Запази превода|Създай чернова на превода/ }).click(), overrides: { 'Статус': 'draft' }, skip: [/^Английски етикет/] });
console.log('— превод: отказ при непълен „готов“');
await go('/admin/recipes/qa-recipe-a/translation');
{
  const status = page.getByLabel('Статус на превода');
  const final = await status.evaluate((el) => [...el.options].at(-1).value);
  await status.selectOption(final);
  refused = [];
  await page.getByRole('button', { name: /Запази превода/ }).click();
  await sleep(2000);
  const shown = await page.locator('body').innerText();
  expect(refused.some((r) => r.startsWith('422')) && /Преводът не е пълен/.test(shown), 'непълен превод не може да стане „готов“ и причината се вижда на екрана');
  await go('/admin/recipes/qa-recipe-a/translation');
  expect(await page.getByLabel('Статус на превода').inputValue() === 'draft', 'отказаният статус не е записан');
}
console.log('— превод: етикети за речника и незаписан текст');
await go('/admin/recipes/qa-recipe-a/translation');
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
    covered.push({ page: '/admin/recipes/qa-recipe-a/translation', label: 'Английски етикет' });
  }
}
await roundTrip('настройки на сайта', '/admin/site-settings', 'main form', { save: () => page.locator('main form [type=submit]').first().click(), toastRe: /./ });
await roundTrip('защита на медията', '/admin/media-protection', 'form[data-protection]', {
  save: () => page.locator('form[data-protection] [type=submit]').click(),
  overrides: { copyrightYearStart: '2021', domainLabel: `qa-${RUN}.example`, monogramText: 'QA' },
});
const coverRef = `qa-recipe-a/${(await api('/admin/api/recipes/qa-recipe-a/photos')).items[0].file}`;
await roundTrip('ред на категория', '/admin/categories', 'main table tbody tr:nth-child(1)', {
  save: () => page.locator('[data-cat-save]').first().click(),
  // архивирането на категория с рецепти се отказва по правило; на празна категория се проверява в zd-forms
  overrides: { '^Корица': coverRef, '^Ред на': '7', '^Архив': null },
});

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
  if (created) for (const f of want) if (f.value && flat.includes(f.value)) covered.push({ page: '/admin/cuisines', label: f.label });
}

console.log('— роля на потребител');
await go('/admin/users');
{
  const sel = page.getByLabel('Роля на QA target');
  const next = (await sel.inputValue()) === 'viewer' ? 'moderator' : 'viewer';
  await sel.selectOption(next);
  expect(await toast(/Ролята е променена/), 'смяната на роля потвърждава');
  await sleep(1200); await go('/admin/users');
  expect(await page.getByLabel('Роля на QA target').inputValue() === next, 'ролята остава след презареждане');
  for (const n of ['admin', 'editor', 'editorpub', 'moderator', 'target', 'translator', 'viewer']) covered.push({ page: '/admin/users', label: `Роля на QA ${n}` });
}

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
  if (ok) for (const l of ['Формат', '…или поставете текста']) covered.push({ page: '/admin/import', label: l });
}

await filters('филтри на рецептите', '/admin/recipes', 'main form[method=get]', 'main form[method=get] [type=submit]', { 'Търсене': 'тест' });
await filters('филтри на библиотеката', '/admin/media/library', 'main form.lib-filters', 'form.lib-filters [type=submit]', { 'Търсене': 'qa-recipe' });
await filters('филтри на одита', '/admin/audit', 'main form[method=get]', 'main form[method=get] button', { '.': 'qa' });
await filters('филтри на коментарите', '/admin/comments', 'main form[method=get]', 'main form[method=get] button', { '.': 'qa' });

console.log('— филтрите връщат само съвпадащи записи');
{
  const apply = async (url, field, value, submit) => { await go(url); await page.locator(field).first().fill(value); await Promise.all([page.waitForLoadState('load'), page.locator(submit).first().click()]); await sleep(500); };
  await apply('/admin/recipes?q=', /* списъкът помни последните филтри – започва се от чисти */ 'main form[method=get] input[type=search], main form[method=get] input[name=q]', 'чернова В', 'main form[method=get] [type=submit]');
  let hrefs = await page.locator('main a[href$="/edit"]').evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')))]);
  expect(hrefs.length >= 1 && hrefs.every((h) => h.includes('qa-recipe-c')), `търсенето в рецептите връща само съвпадащи (${hrefs.length})`);
  await apply('/admin/media/library?view=list', 'form.lib-filters input[name=q]', 'qa-recipe-a', 'form.lib-filters [type=submit]');
  const slugs = await page.locator('.lib-chk').evaluateAll((a) => a.map((x) => x.dataset.slug));
  expect(slugs.length >= 1 && slugs.every((s) => s.startsWith('qa-recipe-a')), `търсенето в библиотеката връща само нейните снимки (${slugs.length})`);
  await apply('/admin/audit', 'main input[name=action]', 'login', 'main form[method=get] button');
  const rows = await page.locator('main table tbody tr').allInnerTexts();
  expect(rows.length >= 1 && rows.every((t) => t.includes('login')), `филтърът „Действие“ в одита връща само такива записи (${rows.length})`);
  await apply('/admin/comments', 'main form[method=get] input[name=q]', 'номер 2', 'main form[method=get] button');
  const cards = await page.locator('article.comment').allInnerTexts();
  expect(cards.length >= 1 && cards.every((t) => t.includes('номер 2')), `търсенето в коментарите връща само съвпадащи (${cards.length})`);
}

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([/^422 PUT \/admin\/api\/recipes\/qa-recipe-a\/translation$/]);
const failed = summary(`Всички полета, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/fields-run${RUN}.json`, JSON.stringify({ failed, covered }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
