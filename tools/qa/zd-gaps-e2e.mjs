// Действия, които другите сценарии не натискат: изход и вход с връщане, автозапис на сървъра и възстановяване от друг браузър, кошче за снимки
// (единично, групово, в друга рецепта), преглед преди качване, филтри на рецепти, медийна библиотека (копиране/преместване), прозорецът за кухня.
// Всяко – с истинско натискане и проверка на записаното на сървъра. PART=1…5 за паралелно изпълнение. Само в изолираната среда.
import crypto from 'node:crypto';
import { BASE, launch, newPage, login, expect, summary, expectApiErrors, makePng } from './lib.mjs';

const PART = process.env.PART || '';
const browser = await launch();
const { page } = await newPage(browser);
page.setDefaultTimeout(9000);
const get = (u, p = page) => p.evaluate(async (x) => (await fetch(x, { credentials: 'same-origin' })).json(), u);
const step = async (part, name, fn) => { if ((PART && PART !== String(part)) || (process.env.ONLY && !name.includes(process.env.ONLY))) return; console.log('— ' + name); try { await fn(); } catch (e) { // какво вижда човекът в този момент: съобщение, грешки във формата, отворен прозорец
    const see = await page.evaluate(() => [...document.querySelectorAll('.toast, .notice.bad, [role=alert], dialog[open]')].map((x) => x.innerText.trim()).filter(Boolean).join(' | ').slice(0, 300)).catch(() => '');
    expect(false, `${name}: ${String(e.message).split('\n')[0]} (ред ${String(e.stack).match(/zd-gaps-e2e\.mjs:(\d+:\d+)/)?.[1]}) ${see}`); } };
const open = async (u, sel) => { await page.goto(BASE + u, { waitUntil: 'load' }); if (sel) await page.waitForSelector(sel); };
const dlg = (name) => page.locator('dialog[open]').getByRole('button', { name }).first();
const order = async (slug) => (await get(`/admin/api/recipes/${slug}/photos`)).items.map((i) => i.file);
const reloads = (fn) => Promise.all([page.waitForEvent('load', { timeout: 15000 }), fn()]);
const sha = async (slug, f) => crypto.createHash('sha256').update(await (await page.request.get(`${BASE}/admin/media/original/${slug}/${f}`)).body()).digest('hex');
await login(page);

await step(1, 'изход и вход с връщане', async () => {
  await open('/admin/comments?status=approved'); await page.getByRole('button', { name: 'Изход' }).click(); await page.waitForURL(/\/admin\/login/);
  expect((await page.request.get(BASE + '/admin/api/publish/status')).status() === 401, 'след „Изход“ сесията е прекратена на сървъра');
  await page.goto(BASE + '/admin/comments?status=approved&slug=qa-recipe-b'); expect(page.url().includes('/admin/login'), 'защитена страница води към входа');
  await page.fill('#email', process.env.E2E_ADMIN_EMAIL); await page.fill('#password', process.env.E2E_ADMIN_PASSWORD); await Promise.all([page.waitForURL(/\/admin\/comments/), page.click('button[type=submit]')]);
  expect(page.url().endsWith('/admin/comments?status=approved&slug=qa-recipe-b'), `ADM-14 след входа се връща същата страница с филтрите (${page.url().replace(BASE, '')})`);
  await page.getByRole('button', { name: 'Изход' }).click(); await page.waitForURL(/\/admin\/login/);
  await page.goto(BASE + '/admin/login?next=' + encodeURIComponent('https://evil.example/x')); await page.fill('#email', process.env.E2E_ADMIN_EMAIL); await page.fill('#password', process.env.E2E_ADMIN_PASSWORD);
  await Promise.all([page.waitForLoadState('load'), page.click('button[type=submit]')]); expect(page.url().startsWith(BASE + '/admin'), 'чужд адрес в next не се приема');
});
await step(1, 'автозапис и възстановяване от друг браузър', async () => {
  await open('/admin/recipes/qa-recipe-c/edit', '#basics'); const t = 'Автозапис ' + Date.now(); const put = page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().endsWith('/autosave'), { timeout: 30000 });
  await page.getByLabel('Въведение').fill(t); expect((await put).status() === 200, 'автозаписът стига до сървъра');
  expect((await get('/admin/api/recipes/qa-recipe-c')).data.intro !== t, 'автозаписът не променя рецептата');
  const b = await newPage(browser); await login(b.page); await b.page.goto(BASE + '/admin/recipes/qa-recipe-c/edit');
  await b.page.locator('dialog[open]').getByRole('button', { name: 'Върни автозаписа' }).click(); await b.page.waitForFunction((x) => [...document.querySelectorAll('textarea')].some((a) => a.value === x), t);
  expect(true === await b.page.evaluate((x) => [...document.querySelectorAll('textarea')].some((a) => a.value === x), t), 'другият браузър възстановява текста');
  await b.page.click('#save-btn'); await b.page.waitForFunction(() => /Запазено/.test(document.querySelector('.toast')?.textContent || ''));
  expect((await get('/admin/api/recipes/qa-recipe-c')).data.intro === t, 'възстановеният текст се записва'); await b.ctx.close();
  await page.evaluate(() => { window.onbeforeunload = null; }); page.once('dialog', (d) => d.accept().catch(() => {}));
});
await step(1, 'филтри на списъка с рецепти', async () => {
  const slugs = () => page.locator('.rc-actions').evaluateAll((a) => a.map((x) => x.dataset.slug).sort());
  const run = async (sel) => { await open('/admin/recipes?view=list'); for (const [k, v] of Object.entries(sel)) await page.locator('#' + k).selectOption(v); await Promise.all([page.waitForURL(/status=/), page.locator('#rc-filters button[type=submit]').click()]); return slugs(); };
  const d = await run({ status: 'draft' }); expect(d.length >= 2 && d.includes('qa-no-photo') && d.includes('qa-recipe-c') && !d.includes('qa-recipe-a'), `състояние „чернова“ (${d.length})`);
  const m = await run({ missing: 'photos' }); expect(m.length === 1 && m[0] === 'qa-no-photo', `липсват снимки (${m})`);
  const c = await run({ category: 'Десерти' }); expect(c.length === 1 && c[0] === 'qa-archived', `категория (${c})`);
  const k = await run({ cuisine: 'italian' }); expect(k.length === 1 && k[0] === 'qa-recipe-a', `кухня (${k})`);
  await open('/admin/recipes?view=list'); const first = async (s) => { await page.locator('#sort').selectOption(s); await Promise.all([page.waitForURL(new RegExp('sort=' + s)), page.locator('#rc-filters button[type=submit]').click()]); return page.locator('.rc-actions').evaluateAll((a) => a.map((x) => x.dataset.title)); };
  const vals = await page.locator('#sort option').evaluateAll((o) => o.map((x) => x.value)); const seen = []; for (const v of vals) seen.push(`${v}:${(await first(v))[0]}`);
  const byTitle = vals.find((v) => /title|name/.test(v)); const names = await first(byTitle); expect(names.join() === [...names].sort((a, b) => a.localeCompare(b, 'bg')).join(), `подредба по име (${seen.join(' · ')})`);
  await page.locator('.rc-chk').first().check(); await page.locator('[data-bulk=clear]').click(); expect(await page.locator('#rc-bar').isHidden(), '„Изчисти избора“');
});
await step(1, 'прозорецът „Редакция на кухня“', async () => {
  await open('/admin/cuisines', '[data-cu-edit]'); const btn = page.locator('[data-cu-edit*=\'"id":"japanese"\']'); const old = JSON.parse(await btn.getAttribute('data-cu-edit'));
  await btn.click(); await page.locator('#ce-en').fill('НЯМА ДА СЕ ЗАПИШЕ'); await dlg('Отказ').click(); await open('/admin/cuisines', '[data-cu-edit]');
  expect(JSON.parse(await btn.getAttribute('data-cu-edit')).en === old.en, '„Отказ“ не записва'); await btn.click();
  const region = await page.locator('#ce-region option').evaluateAll((o) => o.find((x) => !x.selected).value);
  await page.locator('#ce-en').fill('Japanese QA'); await page.locator('#ce-region').selectOption(region); await page.locator('#ce-den').fill('Synthetic description.'); await page.locator('#ce-order').fill('77'); await page.locator('#ce-vis').click(); await reloads(() => dlg('Запази').click());
  const n = JSON.parse(await btn.getAttribute('data-cu-edit')); expect(n.en === 'Japanese QA' && n.region === region && n.descEn === 'Synthetic description.' && n.order === 77 && n.visible === !old.visible, `всички полета са записани (${JSON.stringify([n.en, n.region, n.order, n.visible])})`);
});
await step(2, 'кошче за снимки', async () => {
  const slug = 'qa-big'; await open(`/admin/recipes/${slug}/edit`, '.vcard'); const a = await order(slug); const kill = [a[5], a[6], a[7]];
  for (const f of kill) { const r = page.waitForResponse((x) => x.url().endsWith('/photos/trash')); await page.locator(`.vcard[data-file="${f}"] .vbtn.danger`).click(); if (await page.locator('dialog[open]').count()) await page.locator('dialog[open] .btn.danger').click(); await r; await page.locator(`.vcard[data-file="${f}"]`).waitFor({ state: 'detached' }); }
  expect((await order(slug)).length === a.length - 3, 'три снимки са в кошчето');
  const un = page.waitForResponse((x) => x.url().endsWith('/photos/untrash')); await page.locator('.toast .toast-act').click(); await un; expect((await order(slug)).includes(kill[2]), '„Отмени“ в известието връща последната');
  const card = (f) => page.locator(`#trash-grid .tcard[data-item*="${f}"]`); await open('/admin/media/trash', '#trash-grid');
  await reloads(() => card(kill[0]).getByRole('button', { name: 'Върни', exact: true }).click()); const o1 = await order(slug); expect(o1.indexOf(kill[0]) === a.indexOf(kill[0]), `„Върни“ връща снимката на старото ѝ място (${o1.indexOf(kill[0]) + 1})`);
  await card(kill[1]).locator('.tchk').check(); await page.locator('#trash-target').fill('qa-no-photo'); const h = (await order('qa-no-photo')).length; await reloads(() => page.locator('#trash-restore-other').click());
  expect((await order('qa-no-photo')).length === h + 1 && !(await order(slug)).includes(kill[1]), '„Върни в тази рецепта“ я слага в другата');
  await open(`/admin/recipes/${slug}/edit`, '.vcard'); const r = page.waitForResponse((x) => x.url().endsWith('/photos/trash')); await page.locator(`.vcard[data-file="${a[9]}"] .vbtn.danger`).click(); if (await page.locator('dialog[open]').count()) await page.locator('dialog[open] .btn.danger').click(); await r;
  await open('/admin/media/trash', '#trash-grid'); const n = await page.locator('#trash-grid .tcard').count(); await card(a[9]).getByRole('button', { name: 'Изтрий окончателно' }).click(); await dlg('Отказ').click(); await open('/admin/media/trash', '#trash-grid'); expect((await page.locator('#trash-grid .tcard').count()) === n, '„Отказ“ не трие окончателно');
  await page.locator('#trash-all').click(); await reloads(() => page.locator('#trash-restore').click()); expect((await order(slug)).includes(a[9]), 'груповото „Върни избраните“ връща снимката');
});
await step(2, 'преглед преди качване', async () => {
  const slug = 'qa-one-photo', png = (n, s) => ({ name: n, mimeType: 'image/png', buffer: makePng(900, 600, s) }); await open(`/admin/recipes/${slug}/edit`, '#file-input'); const a = await order(slug);
  await page.setInputFiles('#file-input', [png('a10.png', 71), png('a2.png', 72), png('a1.png', 73), { name: 'лош.png', mimeType: 'image/png', buffer: Buffer.from('не е снимка') }]);
  const names = () => page.locator('#upl-stage .upl-item').evaluateAll((x) => x.map((i) => i.dataset.name)); expect((await names()).filter((n) => n[0] === 'a').join() === 'a1.png,a2.png,a10.png', `естествен ред (${await names()})`); // кирилицата е преди латиницата
  await page.locator('#upl-cancel').click(); expect((await order(slug)).length === a.length, '„Откажи“ не качва нищо');
  await page.setInputFiles('#file-input', [png('a10.png', 71), png('a2.png', 72), png('a1.png', 73), { name: 'лош.png', mimeType: 'image/png', buffer: Buffer.from('не е снимка') }]);
  await page.getByRole('button', { name: 'Надолу: a1.png' }).click(); await page.getByRole('button', { name: 'Махни от качването: a10.png' }).click(); expect((await names()).filter((n) => n[0] === 'a').join() === 'a2.png,a1.png', 'ръчен ред и махнат файл');
  await page.locator('#upl-go').click(); await page.waitForFunction(() => /Готово: 2 от 3/.test(document.querySelector('#upl-batch')?.textContent || ''), null, { timeout: 20000 }); const b = await order(slug);
  expect(b.length === a.length + 2 && (await page.locator('.upl').innerText()).includes('отхвърлена'), `качени 2, невалидната е отхвърлена (${a.length} → ${b.length})`);
  await page.setInputFiles('#file-input', [png('пак.png', 72)]); await page.locator('#upl-go').click(); await page.waitForFunction(() => /Готово: 0 от 1/.test(document.querySelector('#upl-batch')?.textContent || '')); expect((await order(slug)).length === b.length, 'същата снимка втори път се отказва');
});
await step(2, 'медийна библиотека', async () => {
  const lib = '/admin/media/library?q=' + encodeURIComponent('Тест рецепта А'); const src = await order('qa-recipe-a'), b0 = await order('qa-recipe-b'); await open(lib, '#lib-items'); const f = src[3], h = await sha('qa-recipe-a', f);
  const pick = async (file, mode) => { await page.locator(`.lib-chk[data-file="${file}"][data-slug="qa-recipe-a"]`).check(); await page.locator('#lib-target').fill('qa-recipe-b'); await page.locator(mode === 'copy' ? '#lib-copy' : '#lib-move').click(); };
  await pick(f, 'copy'); await dlg('Отказ').click(); expect((await order('qa-recipe-b')).length === b0.length, '„Отказ“ не копира'); await reloads(async () => { await page.locator('#lib-copy').click(); await page.locator('dialog[open] .btn').first().click(); });
  const b1 = await order('qa-recipe-b'); const added = b1.filter((x) => !b0.includes(x)); expect(added.length === 1 && (await order('qa-recipe-a')).length === src.length && (await sha('qa-recipe-b', added[0])) === h, 'копирането добавя същия оригинал (SHA-256) и не пипа източника');
  await open(lib, '#lib-items'); await pick(src[4], 'move'); await reloads(() => page.locator('dialog[open] .btn').first().click()); expect(!(await order('qa-recipe-a')).includes(src[4]) && (await order('qa-recipe-b')).length === b1.length + 1, 'преместването я маха оттам и я добавя тук');
  await open('/admin/media/library', '#lib-items'); await page.locator('[name=flag]').selectOption('cover'); await page.locator('[name=category]').selectOption('Супи'); await page.locator('.lib-filters button[type=submit]').click(); await page.waitForURL(/flag=cover/);
  const t = await page.locator('#lib-items').innerText(); expect(t.includes('Тест рецепта А') && !t.includes('Тест рецепта Б'), 'филтър по роля и категория'); await page.getByRole('link', { name: 'Изчисти' }).click(); await page.waitForURL((u) => !u.search); expect((await page.locator('.lib-chk').count()) > 20, '„Изчисти“ маха филтрите');
});
await step(3, '„Отказ“ във всеки въпрос не променя нищо', async () => {
  let writes = 0; const count = (r) => { if (!['GET', 'HEAD'].includes(r.method()) && r.url().includes('/admin/')) writes++; }; page.on('request', count);
  const refuse = async (u, loc, what) => { await open(u); const b = page.locator(loc).first(); await b.waitFor(); const before = writes; await b.click(); await dlg('Отказ').click(); await page.waitForTimeout(150); expect(writes === before && (await page.locator('dialog[open]').count()) === 0, `„Отказ“: ${what}`); };
  await refuse('/admin', '[data-api$="/action"][data-confirm]', 'изтриване на коментар от таблото'); await refuse('/admin/comments?status=approved', '[data-api$="/action"][data-confirm]', 'изтриване на коментар');
  await refuse('/admin/categories', '[data-rename=category]', 'преименуване на категория');
  for (const [a, t] of [['[data-user-toggle]', 'изключване на потребител'], ['[data-user-pass]', 'нова парола'], ['[data-user-revoke]', 'прекратяване на сесии']]) await refuse('/admin/users', a, t);
  await open('/admin/recipes/qa-recipe-a/edit', '#basics'); await page.getByLabel('Въведение').fill('Променен оригинал ' + Date.now()); await page.click('#save-btn'); await page.waitForFunction(() => /Запазено/.test(document.querySelector('.toast')?.textContent || '')); // преводът става остарял
  await refuse('/admin/recipes/qa-recipe-a/translation', 'button:has-text("Преводът е актуален")', 'потвърждаване на превод');
  await open('/admin/recipes/new', '#ingredients'); const ing = page.getByLabel('Име на съставката'); await ing.first().fill('опитна'); await page.getByRole('button', { name: 'Изтрий съставката' }).first().click(); await dlg('Отказ').click(); expect((await ing.first().inputValue()) === 'опитна', '„Отказ“: съставката остава');
  const n = await ing.count(); await page.getByRole('button', { name: 'Изтрий съставката' }).first().click(); await dlg('Изтрий').click(); expect((await ing.count()) === n - 1, '„Изтрий“ маха съставката'); page.off('request', count);
});
await step(3, 'роли на потребители и сесии', async () => {
  await open('/admin/users', '[data-user-role]');
  const row = page.locator('tr', { hasText: 'QA target' }); const sel = row.locator('[data-user-role]'); const old = await sel.inputValue(), to = old === 'viewer' ? 'translator' : 'viewer';
  await reloads(() => sel.selectOption(to)); expect((await page.locator('tr', { hasText: 'QA target' }).locator('[data-user-role]').inputValue()) === to, `ролята е сменена и остава след презареждане (${old} → ${to})`);
  const b = await newPage(browser); await login(b.page); await open('/admin/settings', '[data-sessions] li'); const cut = page.locator('[data-sessions] li').getByRole('button', { name: 'Прекрати' }).first(); const before = await page.locator('[data-sessions] li').count();
  const done = page.waitForResponse((r) => r.url().endsWith('/sessions/revoke')); await cut.click(); await done; await page.waitForFunction((k) => document.querySelectorAll('[data-sessions] li').length === k - 1, before);
  expect((await b.page.request.get(BASE + '/admin/api/publish/status')).status() === 401, 'прекратената сесия вече не работи'); expect((await page.request.get(BASE + '/admin/api/publish/status')).status() === 200, 'своята сесия остава'); await b.ctx.close();
});
await step(3, 'всички филтри на медийната библиотека', async () => {
  await open('/admin/media/library', '.lib-filters'); const names = await page.locator('.lib-filters select').evaluateAll((a) => a.map((x) => [x.name, [...x.options].map((o) => o.value)])); const all = await page.locator('.lib-chk').count(); const bad = []; let tried = 0;
  const state = (v) => page.evaluate(async ([n, v]) => { const r = await fetch(`/admin/media/library?${n}=${encodeURIComponent(v)}`); const d = new DOMParser().parseFromString(await r.text(), 'text/html'); return [r.status, d.querySelector(`.lib-filters [name=${n}] option[selected]`)?.value, d.querySelectorAll('.lib-chk').length]; }, v);
  for (const [name, vals] of names) {
    const v0 = vals.filter(Boolean).at(-1); await open('/admin/media/library', '.lib-filters'); await page.locator(`.lib-filters [name=${name}]`).selectOption(v0); await Promise.all([page.waitForURL((u) => u.searchParams.get(name) === v0), page.locator('.lib-filters button[type=submit]').click()]);
    if ((await page.locator(`.lib-filters [name=${name}]`).inputValue()) !== v0) bad.push(`${name}=${v0}`); // едно истинско избиране на филтър, останалите стойности – със същия адрес
    const rest = vals.filter(Boolean); tried += rest.length;
    for (let i = 0; i < rest.length; i += 6) await Promise.all(rest.slice(i, i + 6).map(async (v) => { const [st, sel, n] = await state([name, v]); if (st !== 200 || sel !== v || n > all) bad.push(`${name}=${v}:${st}/${sel}/${n}`); }));
  }
  expect(!bad.length && tried > 15, `всеки избор се прилага и остава избран (${names.length} филтъра, ${tried} стойности) ${bad}`);
});
await step(4, 'изглед на галерията, ред от историята, снимка към стъпка', async () => {
  const slug = 'qa-recipe-a'; await open(`/admin/recipes/${slug}/edit`, '.vcard'); const size = page.getByLabel('Размер на снимките'), fit = page.getByLabel('Изрязване на миниатюрите'); const pick = async (l) => { const v = await l.locator('option').evaluateAll((o) => o.find((x) => !x.selected).value); await l.selectOption(v); return v; };
  const s1 = await pick(size), f1 = await pick(fit); await open(`/admin/recipes/${slug}/edit`, '.vcard'); expect((await size.inputValue()) === s1 && (await fit.inputValue()) === f1 && (await page.locator(`[data-size="${s1}"][data-fit="${f1}"]`).count()) === 1, `размерът и изрязването се помнят (${s1}, ${f1})`);
  const o0 = await order(slug); const w = page.waitForResponse((r) => r.url().endsWith('/photos/layout')); await page.locator('.vcard').first().focus(); await page.keyboard.press('Alt+ArrowRight'); let moved = await w.catch(() => null);
  const o1 = await order(slug); expect(!!moved && o1.join() !== o0.join(), 'редът е сменен от клавиатурата');
  await open(`/admin/recipes/${slug}/edit`, '.gal-history'); await page.locator('.gal-history summary').click(); const rev = page.getByLabel('Върни подредба от историята'); await page.waitForFunction(() => document.querySelectorAll('.gal-history option').length > 2); await rev.selectOption({ index: 2 }); // 1 = текущото състояние
  await page.locator('.gal-history button').click(); const back = page.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes(`/recipes/${slug}/`)); await dlg('Върни реда').click(); await back; await page.waitForTimeout(500); expect((await order(slug)).join() === o0.join(), 'редът от историята е върнат');
  await open(`/admin/recipes/${slug}/edit`, '#steps .rep-item'); const st = page.getByLabel('Снимка към стъпка 2'); const st2 = (await st.count()) ? st : page.locator('#steps .rep-item').nth(1).locator('select'); const val = await st2.locator('option').evaluateAll((o) => o.find((x) => x.value && !x.selected).value); await st2.selectOption(val); await page.click('#save-btn'); await page.waitForFunction(() => /Запазено/.test(document.querySelector('.toast')?.textContent || ''));
  expect((await get(`/admin/api/recipes/${slug}`)).data.steps[1].photo === val, 'снимката към стъпката е записана');
});
await step(4, 'състояние на рецептата → „Към публикуването“', async () => {
  await open('/admin/recipes/qa-recipe-b/edit', '#save-btn'); await page.getByRole('button', { name: 'Архивирай' }).first().click(); if (await page.locator('dialog[open]').count()) await page.locator('dialog[open] .btn').first().click();
  const go = page.locator('dialog[open]').getByRole('button', { name: 'Към публикуването' }); await go.waitFor(); await Promise.all([page.waitForURL(/\/admin\/publish/), go.click()]); expect((await get('/admin/api/recipes/qa-recipe-b')).data.publication === 'archived', 'състоянието е сменено и се отваря публикуването');
});
await step(4, 'всички изображения в администрацията се зареждат', async () => {
  const seen = {}, bad = []; page.on('response', (r) => { const m = r.url().match(/\/admin\/media\/([a-z-]+)\//); if (!m || r.request().resourceType() !== 'image') return; (seen[m[1]] ??= new Set()).add(r.url()); if (r.status() >= 400) bad.push(`${r.status()} ${r.url().replace(BASE, '')}`); });
  for (const u of ['/admin', '/admin/recipes?view=grid', '/admin/media?recipe=qa-recipe-a', '/admin/media/library?view=grid', '/admin/media/trash', '/admin/recipes/trash', '/admin/recipes/qa-recipe-a/edit', '/admin/recipes/qa-recipe-a/translation', '/admin/recipes/qa-recipe-a/watermark', '/admin/recipes/qa-recipe-a/story', '/admin/recipes/qa-recipe-a/preview']) {
    await open(u); await page.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 4000))]); });
    const broken = await page.evaluate(() => [...document.images].filter((i) => i.src && i.complete && !i.naturalWidth && i.checkVisibility()).map((i) => i.getAttribute('src').slice(0, 90))); if (broken.length) bad.push(`${u}: ${broken.slice(0, 2)}`);
  }
  await open('/admin/recipes/qa-recipe-a/edit', '.vcard'); await page.locator('.vcard').first().focus(); await page.keyboard.press('Enter'); await page.locator('dialog.viewer[open] img').waitFor(); await page.waitForTimeout(800); await page.keyboard.press('Escape');
  expect(!bad.length, `няма счупено изображение (${Object.entries(seen).map(([k, v]) => `${k}: ${v.size}`).join(', ')}) ${bad.slice(0, 4).join(' | ')}`);
});
await step(5, 'табло: бързо модериране', async () => {
  const stat = async (id) => { const h = await page.request.get(`${BASE}/admin/comments?status=all&slug=${id[1]}`); const t = await h.text(); const i = t.indexOf(`data-comment="${id[0]}"`); return i < 0 ? 'няма го' : t.slice(i, i + 900).replace(/<[^>]+>/g, ' '); };
  const act = async (name, want, confirm) => { await open('/admin'); const b = page.locator('[data-api$="/action"]', { hasText: name }).first(); await b.waitFor(); const id = (await b.getAttribute('data-api')).match(/comments\/(\d+)/)[1]; const card = page.locator(`[data-comment="${id}"]`).first(); const slug = (await card.innerHTML()).match(/slug=([a-z0-9-]+)|recepti\/([a-z0-9-]+)|recipes\/([a-z0-9-]+)/); await reloads(async () => { await b.click(); if (confirm) await page.locator('dialog[open] .btn').first().click(); });
    const s = await stat([id, slug ? slug[1] || slug[2] || slug[3] : '']); expect(want.test(s), `табло „${name}“: коментарът е записан като ${want.source}`); };
  await act('Скрий', /Скрит/); await act('Отхвърли', /Отхвърлен/); await act('Изтрий', /Изтрит|няма го/, true);
});
await step(5, 'архив на категория и вид резервно копие', async () => {
  await open('/admin/categories', '[data-cat-archived]'); const used = page.locator('tr', { has: page.locator('[data-cat-save="Супи"]') }); await used.locator('[data-cat-archived]').check(); const no = page.waitForResponse((r) => r.url().endsWith('/categories/meta')); await used.locator('[data-cat-save]').click();
  expect((await no).status() === 409 && /\S/.test(await page.locator('.toast').innerText()), 'категория с рецепти не се архивира и се показва причина');
  await open('/admin/categories', '#nc-bg'); const nf = page.locator('form[action="/admin/api/categories"]'); await page.locator('#nc-bg').fill('Празна проба'); const en = nf.locator('[name=en]'); if (await en.count()) await en.fill('Empty test'); await reloads(() => nf.locator('[type=submit]').click());
  const row = () => page.locator('tr', { has: page.locator('[data-cat-save="Празна проба"]') }); await row().locator('[data-cat-archived]').check(); const w = page.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes('/admin/api/')); await reloads(() => row().locator('[data-cat-save]').click()); expect((await w).status() === 200, 'категорията се записва'); // страницата се презарежда сама след записа
  await open('/admin/categories', '[data-cat-archived]'); expect(await row().locator('[data-cat-archived]').isChecked() && (await row().innerText()).includes('Архив'), 'отметката „Архив“ остава след презареждане');
  await open('/admin/backups', '[name=withContent]'); await page.locator('[name=withContent]').uncheck(); const n = await page.locator('table tbody tr').count(); await reloads(() => page.locator('form', { has: page.locator('[name=withContent]') }).locator('button[type=submit]').click());
  expect((await page.locator('table tbody tr').count()) === n + 1 && (await page.locator('table tbody').innerText()).includes('само база'), 'без отметката копието е „само база“');
});
await step(5, 'медийна библиотека: избор', async () => {
  await open('/admin/media/library', '#lib-all'); const all = await page.locator('.lib-chk').count(); await page.locator('#lib-all').click(); expect((await page.locator('.lib-chk:checked').count()) === all && (await page.locator('#lib-count').innerText()).includes(String(all)), `„Избери всички“ (${all})`);
  await page.locator('.lib-chk').first().uncheck(); expect((await page.locator('#lib-count').innerText()).includes(String(all - 1)), 'броят следва отделната отметка');
  const d = page.locator('details', { hasText: 'Технически данни' }).first(); await d.locator('summary').click(); expect(await d.evaluate((x) => x.open) && (await d.innerText()).length > 30, '„Технически данни“ се отваря');
});
await step(5, 'редактор: групи, стъпки, етикети, галерия, сваляне от сайта', async () => {
  const slug = 'qa-recipe-a', url = `/admin/recipes/${slug}/edit`, data = async () => (await get(`/admin/api/recipes/${slug}`)).data; const save = async () => { await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => { t.textContent = ''; })); await page.click('#save-btn'); await page.waitForFunction(() => /Запазено/.test(document.querySelector('.toast')?.textContent || '')); };
  const press = (root) => async (n, i = 0) => page.locator(root).getByRole('button', { name: n }).nth(i).click(); const ing = press('#ingredients');
  await open(url, '#ingredients'); const g0 = (await data()).ingredients; await ing('+ Съставка'); await page.getByLabel('Име на съставката').nth(g0[0].items.length).fill('нова съставка');
  await ing('+ Нова група съставки'); const titles = page.locator('#ingredients .group-head input'); await titles.nth(g0.length).fill('Втора група'); await page.locator('#ingredients .rep-list').first().locator(':scope > li').nth(g0.length).getByLabel('Име на съставката').first().fill('захар');
  await ing('Премести групата надолу'); const chip = page.locator('#basics .chip button[aria-label^="Премахни"]').first(); const tag = (await chip.getAttribute('aria-label')).match(/„(.+)“/)[1]; await chip.click(); await save();
  const g1 = await data(); expect(g1.ingredients.length === g0.length + 1 && g1.ingredients[0].title === 'Втора група' && g1.ingredients[1].items.at(-1).name === 'нова съставка', `нова съставка, нова група и „надолу“ са записани (${g1.ingredients.map((x) => x.title || '—').join(' / ')})`);
  expect(![...(g1.method ?? []), ...(g1.tags ?? []), ...(g1.allergens ?? [])].includes(tag), `„Премахни“ маха етикета (${tag})`);
  await open(url, '.vcard'); const o = await order(slug); await page.locator('.gal-tools, .gal-bar, #photos').getByRole('button', { name: 'Избери всички' }).first().click(); expect((await page.locator('.vcard[aria-selected=true], .vcard.sel').count()) === o.length, `галерия „Избери всички“ (${o.length})`);
  await page.getByRole('button', { name: 'Премахни избора' }).click(); expect((await page.locator('.vcard.sel').count()) === 0, '„Премахни избора“'); // избрана снимка се влачи заедно с другите избрани
  const star = page.locator('.vcard').nth(2).locator('[aria-label^="Направи снимка"]').first(); const f = await page.locator('.vcard').nth(2).getAttribute('data-file'); const w = page.waitForResponse((r) => r.url().endsWith('/photos/roles')); await star.click(); await w; await page.locator('.vcard').nth(2).locator('[aria-label^="Заглавна: снимка"]').click(); await page.waitForTimeout(200); expect((await data()).cover === f, 'заглавната е сменена на сървъра');
  const h = page.locator('.vcard').first().locator('[aria-label^="Премести снимка"]').first(); await h.scrollIntoViewIfNeeded(); await h.hover(); const a = await h.boundingBox(), z = await page.locator('.vcard').nth(3).boundingBox(); const lay = page.waitForResponse((r) => r.url().endsWith('/photos/layout')); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + 30, a.y + 20, { steps: 4 }); const b2 = await page.locator('.vcard').nth(3).boundingBox() ?? z; await page.mouse.move(b2.x + b2.width * 0.8, b2.y + b2.height / 2, { steps: 12 }); await page.mouse.up(); await lay;
  const o2 = await order(slug); expect(o2.indexOf(o[0]) > 0 && o2.length === o.length, `дръжката мести снимката (позиция 1 → ${o2.indexOf(o[0]) + 1})`);
  await open(url, '[data-state]'); const st = page.waitForResponse((r) => r.url().endsWith('/state')); await page.getByRole('button', { name: 'Премахни от сайта' }).first().click(); await st; await page.locator('dialog[open] .btn').first().click(); expect((await data()).publication === 'draft', '„Премахни от сайта“ я прави чернова');
});
await step(5, 'нова рецепта: ред на съставки, групи и стъпки', async () => {
  await open('/admin/recipes/new', '#ingredients'); const t = 'Тест подредба ' + Date.now(); await page.getByLabel('Заглавие (на български)').fill(t); await page.getByLabel('Категория (вид ястие)').fill('Супи'); await page.getByLabel('Кратко описание (до 240 знака)').fill('Синтетична рецепта за проверка на подредбата.');
  const ing = page.locator('#ingredients'), B = (n, i = 0) => ing.getByRole('button', { name: n }).nth(i); await page.getByLabel('Име на съставката').first().fill('първа'); await B('+ Съставка').click(); await page.getByLabel('Име на съставката').nth(1).fill('втора'); await B('Премести надолу').click();
  await B('+ Нова група съставки').click(); await ing.locator('.group-head input').nth(1).fill('Група Б'); await ing.getByLabel('Име на съставката').last().fill('трета'); await B('Премести групата нагоре', 1).click();
  const st = page.locator('#steps'), txt = st.getByLabel('Какво се прави'); while ((await txt.count()) < 3) await page.locator('[data-add-step]').click(); for (const [i, x] of ['едно', 'две', 'три'].entries()) await txt.nth(i).fill(`Стъпка ${x} за проверка.`);
  await st.getByRole('button', { name: 'Премести нагоре' }).nth(2).click(); await st.getByRole('button', { name: 'Премести надолу' }).first().click(); await st.getByRole('button', { name: 'Изтрий стъпката' }).nth(2).click(); await dlg('Изтрий').click();
  expect((await st.locator('select option').count()) === (await st.locator('select').count()), 'преди първия запис няма снимки за избор към стъпка'); await page.click('#save-btn'); await page.waitForURL(/\/admin\/recipes\/[a-z0-9-]+\/edit/, { timeout: 15000 });
  const d = (await get('/admin/api/recipes/' + page.url().match(/recipes\/([^/]+)\/edit/)[1])).data; const seq = JSON.stringify([d.ingredients.map((g) => g.items.map((i) => i.name)), d.steps.map((s) => s.text.split(' ')[1])]); expect(seq === JSON.stringify([[['трета'], ['втора', 'първа']], ['три', 'едно']]), `записаният ред е този от екрана (${seq})`);
});
expectApiErrors([/^401 GET \/admin\/api\/publish\/status/, /^409 PUT \/admin\/api\/categories\/meta/]);
await browser.close();
process.exit(summary(`Допълнителни действия${PART ? ' ' + PART : ''}`) ? 1 : 0);
