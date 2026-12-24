// Одит 23.12.2026: по една проверка за всеки намерен дефект (ADM-01…ADM-28). Със стария код всяка от тях пада. Само в изолираната среда.
// Нужен е дълъг списък с коментари: QA_LONG_LIST=1 bash tools/qa/run-zd-e2e.sh zd-defects-e2e.mjs (ONLY=ADM-12,ADM-13 – само избраните)
import { BASE, launch, newPage, login, expect, summary, expectApiErrors } from './lib.mjs';

const browser = await launch();
const { page } = await newPage(browser);
page.setDefaultTimeout(9000);
page.on('dialog', (d) => d.accept().catch(() => {})); // beforeunload
await login(page);
const get = (u) => page.evaluate(async (x) => (await fetch(x, { credentials: 'same-origin' })).json(), u);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const step = async (name, fn) => { if (ONLY.length && !ONLY.some((x) => name.startsWith(x))) return; console.log('— ' + name); try { await fn(); } catch (e) { const see = await page.evaluate(() => [...document.querySelectorAll('.toast, .notice.bad, dialog[open]')].map((x) => x.innerText.trim()).filter(Boolean).join(' | ').slice(0, 300)).catch(() => ''); expect(false, `${name}: ${String(e.message).split('\n')[0]} (ред ${String(e.stack).match(/defects-e2e\.mjs:(\d+:\d+)/)?.[1]}) ${see}`); } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); } };
const open = async (u, sel) => { await page.goto(BASE + u, { waitUntil: 'load' }); if (sel) await page.waitForSelector(sel); };
const copies = async () => (await get('/admin/api/media/recipes?q=' + encodeURIComponent('копие'))).items.length;

await step('ADM-01 прелистване на коментари', async () => {
  await open('/admin/comments?status=rejected&slug=qa-big&q=' + encodeURIComponent('дълъг списък'));
  const n = await page.locator('.comment').count();
  await page.locator('.pager a', { hasText: 'Напред' }).click(); await page.waitForURL(/page=2/);
  const u = new URL(page.url());
  expect(n === 20 && u.searchParams.get('slug') === 'qa-big' && u.searchParams.get('q') === 'дълъг списък', `ADM-01 „Напред“ пази рецептата и търсенето (${u.search})`);
});
await step('ADM-02 страница след края', async () => {
  await open('/admin/comments?status=rejected&slug=qa-big&page=7');
  expect((await page.locator('.comment').count()) === 5, 'ADM-02 страница след края показва последната, а не „Няма коментари“');
});
await step('ADM-03 диалози за кухня', async () => {
  await open('/admin/cuisines', '[data-cu-edit]');
  await page.locator('[data-cu-edit]').first().click(); await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape');
  await page.locator('[data-cu-edit]').nth(1).click(); await page.waitForSelector('dialog[open]');
  expect((await page.locator('dialog').count()) === 1 && (await page.locator('#ce-bg').count()) === 1, 'ADM-03 след Escape старият диалог е махнат и полетата не се дублират');
  await page.keyboard.press('Escape');
});
await step('ADM-04 двойно натискане на „Дублирай“', async () => {
  await open('/admin/recipes?q=' + encodeURIComponent('Тест рецепта Б')); const a = await copies();
  await page.locator('.rc-actions[data-slug="qa-recipe-b"] [data-act=dup]').dblclick(); await page.waitForURL(/kopie[^/]*\/edit/); await page.waitForSelector('#pubpanel');
  const b = await copies(); expect(b === a + 1, `ADM-04 в списъка: едно копие (${a} → ${b})`);
  await open('/admin/recipes/qa-one-photo/edit', '#pubpanel');
  await page.locator('#pubpanel').getByRole('button', { name: 'Дублирай' }).dblclick(); await page.waitForURL(/kopie[^/]*\/edit/); await page.waitForSelector('#pubpanel');
  const c = await copies(); expect(c === b + 1, `ADM-04 в редактора: едно копие (${b} → ${c})`);
});
await step('ADM-05 следене на публикуването при прекъсната връзка', async () => {
  let k = 0; // само отговорът за състоянието е подменен: върви → няма връзка → готово
  await page.route('**/admin/api/publish/status', (r) => { k++; if (k === 2) return r.abort('internetdisconnected'); return r.fulfill({ json: { job: { id: 9, status: k < 3 ? 'running' : 'succeeded', stage: 'сглобяване на сайта', startedAt: Date.now() - 4000, finishedAt: k < 3 ? null : Date.now(), releaseId: 'r-test' }, log: '' } }); });
  await open('/admin/publish');
  const ok = await page.waitForFunction(() => /Готово/.test(document.querySelector('[data-publish-stage]')?.textContent || ''), null, { timeout: 15000 }).then(() => true, () => false);
  expect(ok, `ADM-05 след кратко прекъсване следенето продължава до края („${await page.locator('[data-publish-stage]').innerText()}“)`);
});
await step('ADM-06 предупреждение за над 50 рецепти', async () => {
  await page.route('**/admin/api/recipes/*/impact', (r) => r.fulfill({ json: { live: true, photos: 1, hasTranslation: false } }));
  await open('/admin/recipes', '.rc-chk');
  await page.evaluate(() => { const c = document.querySelector('.rc-chk').closest('tr, .rc-card'); for (let i = 0; i < 60; i++) { const n = c.cloneNode(true); n.querySelector('.rc-chk').dataset.slug = 'qa-klon-' + i; c.after(n); } });
  await page.locator('#rc-all').check(); const n = await page.locator('.rc-chk:checked').count();
  await page.locator('[data-bulk=trash]').click(); const t = await page.locator('dialog[open]').innerText();
  expect(n > 60 && t.includes(`Публикувани сега на сайта: ${n}.`), `ADM-06 броят е за всички ${n} избрани (${t.match(/на сайта: \d+/)?.[0]})`);
  await page.locator('dialog[open]').getByRole('button', { name: 'Отказ' }).click();
});
await step('ADM-07 двойно изпращане на отговор', async () => {
  await open('/admin/comments?status=approved', '.comment'); const mark = 'Отговор ' + Date.now();
  await page.locator('[data-reply-toggle]').first().click(); await page.locator('[data-reply-form]:not([hidden]) textarea').fill(mark);
  await page.locator('[data-reply-form]:not([hidden]) button[type=submit]').dblclick(); await page.waitForTimeout(1500);
  await open('/admin/comments?status=all&q=' + encodeURIComponent(mark)); const n = await page.locator('.comment').count();
  expect(n === 1, `ADM-07 двойно натискане публикува един отговор (${n})`);
});
await step('ADM-08 две бързи отметки на кухни', async () => {
  await page.route('**/recipes/qa-recipe-b/cuisines', async (r) => { if (r.request().method() === 'PUT') await new Promise((x) => setTimeout(x, 700)); await r.continue(); });
  await open('/admin/recipes/qa-recipe-b/edit', '[data-cuisine]');
  const free = await page.locator('[data-cuisine]:not(:checked)').evaluateAll((a) => a.slice(0, 2).map((x) => x.dataset.cuisine));
  for (const id of free) await page.locator(`[data-cuisine="${id}"]`).click();
  await page.waitForTimeout(3000);
  const { assigned } = await get('/admin/api/recipes/qa-recipe-b/cuisines');
  expect(free.length === 2 && free.every((x) => assigned.includes(x)), `ADM-08 и двете кухни са записани (${free.join(', ')} → ${assigned.join(', ')})`);
});
await step('ADM-09 фокус при подреждане от клавиатурата', async () => {
  await open('/admin/recipes/qa-recipe-a/edit', '#steps .rep-item');
  const at = () => page.evaluate(() => { const a = document.activeElement; const li = a?.closest('.rep-item'); return `${a?.getAttribute('aria-label') ?? a?.tagName}@${li ? [...li.parentElement.children].indexOf(li) + 1 : '-'}`; });
  await page.locator('#steps .rep-item').first().getByRole('button', { name: 'Премести надолу' }).focus(); await page.keyboard.press('Enter');
  const s = await at(); expect(s === 'Премести надолу@2', `ADM-09 стъпки: фокусът остава на преместения ред (${s})`);
  await page.locator('#ingredients .rep-item .rep-item').first().getByRole('button', { name: 'Премести надолу' }).focus(); await page.keyboard.press('Enter');
  const g = await at(); expect(g === 'Премести надолу@2', `ADM-09 съставки: фокусът остава на преместения ред (${g})`);
});
await step('ADM-10 връщане на ревизия с незаписани промени', async () => {
  await open('/admin/recipes/qa-recipe-c/edit', '#basics');
  await page.getByLabel('Въведение').fill('първи запис'); await page.click('#save-btn'); await page.waitForSelector('[data-restore]');
  const before = (await get('/admin/api/recipes/qa-recipe-c/revisions')).revisions.length;
  await page.getByLabel('Въведение').fill('НЕЗАПИСАН ТЕКСТ'); await page.locator('[data-restore]').first().click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Върни' }).click(); await page.waitForTimeout(2500);
  const after = (await get('/admin/api/recipes/qa-recipe-c/revisions')).revisions.length;
  expect(after === before + 2, `ADM-10 незаписаното влиза в историята преди връщането (ревизии ${before} → ${after})`);
});
await step('ADM-11 две бързи завъртания', async () => {
  const sent = []; page.on('request', (r) => { if (/\/rotate$/.test(r.url())) sent.push(r.postDataJSON().rotation); });
  await open('/admin/recipes/qa-one-photo/edit', '#photo-details');
  await page.locator('#photo-details summary').click(); await page.getByRole('button', { name: 'Завърти на 90 градуса' }).first().dblclick(); await page.waitForTimeout(4000);
  expect(sent.at(-1) === 180, `ADM-11 две натискания = 180° (${sent.join(' → ')})`);
});
await step('ADM-12 незаписано описание на снимка и действие в галерията', async () => {
  await open('/admin/recipes/qa-recipe-b/edit', '#photo-details'); await page.locator('#photo-details > summary').click();
  const alt = page.locator('.pcard').nth(2).getByLabel('Описание на снимката (alt)'), txt = 'Незаписано описание ' + Date.now();
  await alt.fill(txt); const done = page.waitForResponse((r) => r.url().endsWith('/photos/roles'));
  await page.locator('.vcard').nth(3).locator('.vbtn', { hasText: 'Заглавна' }).click(); await done; await page.waitForTimeout(400);
  const now = await page.locator('.pcard').evaluateAll((a, t) => a.some((c) => c.querySelector('textarea').value === t), txt);
  expect(now, 'ADM-12 описанието остава след смяна на заглавната');
  await page.click('#save-btn'); await page.waitForFunction(() => /Запазено/.test(document.querySelector('.toast')?.textContent || ''));
  const d = await get('/admin/api/recipes/qa-recipe-b'); expect(JSON.stringify(d.data.photos).includes(txt), 'ADM-12 и се записва на сървъра');
});
await step('ADM-13 разместени стъпки и действие в галерията', async () => {
  await open('/admin/recipes/qa-recipe-a/edit', '#steps .rep-item');
  const pairs = () => page.locator('#steps .rep-item').evaluateAll((a) => a.map((li) => li.querySelector('textarea').value.slice(0, 14) + ' → ' + li.querySelector('select').value.slice(0, 12)).sort().join(' | '));
  const before = await pairs(); await page.locator('#steps .rep-item').first().getByRole('button', { name: 'Премести надолу' }).click();
  const done = page.waitForResponse((r) => r.url().endsWith('/photos/roles'));
  await page.locator('.vcard').nth(5).locator('.vbtn', { hasText: 'Заглавна' }).click(); await done; await page.waitForTimeout(400);
  const after = await pairs(); expect(before === after, `ADM-13 всяка снимка остава при своята стъпка (${before} ⇒ ${after})`);
});
// ---- Намерени при независимия преглед ----
const ed = (slug, p = page) => p.goto(`${BASE}/admin/recipes/${slug}/edit`, { waitUntil: 'load' }).then(() => p.waitForSelector('.vcard')).then(() => p.waitForTimeout(500)).then(async () => { const d = p.locator('dialog[open]', { hasText: /незаписани промени|автозапис/ }); if (await d.count()) { await d.getByRole('button', { name: 'Отказ' }).click(); await p.waitForTimeout(200); } }); // предложение от предишна проверка
const json = async (slug) => (await get('/admin/api/recipes/' + slug));
const toastOf = (p) => p.evaluate(() => [...document.querySelectorAll('.toast, .errlist, .notice.bad')].map((x) => x.innerText).join(' | '));
const saveOn = async (p) => { const w = p.waitForResponse((r) => r.request().method() === 'PUT' && /\/api\/recipes\/[a-z0-9-]+$/.test(r.url())); await p.click('#save-btn'); const s = (await w).status(); await p.waitForTimeout(400); return s; };
const undo = async () => { const w = page.waitForResponse((r) => r.url().endsWith('/photos/untrash')); await page.locator('#photos').getByRole('button', { name: /Отмени/ }).first().click(); await w; await page.waitForTimeout(500); };
const trash = async (i) => { const w = page.waitForResponse((r) => r.url().endsWith('/photos/trash')); await page.locator('.vcard').nth(i).locator('[aria-label^="Изтрий снимка"]').click(); const d = page.locator('dialog[open]'); await page.waitForTimeout(250); if (await d.count()) await d.getByRole('button', { name: /^Изтрий/ }).click(); await w; await page.waitForTimeout(400); };
const alts = (p) => p.locator('.pcard').evaluateAll((a) => a.map((c) => c.querySelector('textarea').value));
await step('ADM-12б описание на снимка, изтрита и върната', async () => {
  await ed('qa-recipe-b'); await page.locator('#photo-details > summary').click(); const f = await page.locator('.vcard').nth(4).getAttribute('data-file'), txt = 'Чернова на описание ' + Date.now();
  const i = await page.locator('.pcard').evaluateAll((a, x) => a.findIndex((c) => c.dataset.file === x), f); await page.locator('.pcard').nth(i).getByLabel('Описание на снимката (alt)').fill(txt);
  await trash(4); await undo(); expect((await alts(page)).includes(txt), 'ADM-12 незаписаното описание се връща заедно със снимката');
});
await step('ADM-13б редактирана стъпка, изтрита и върната снимка', async () => {
  await ed('qa-recipe-a'); const row = page.locator('#steps .rep-item').first(), was = await row.locator('select').inputValue(); await row.locator('textarea').first().fill('Променен, още незаписан текст на стъпката.');
  const i = await page.locator('.vcard').evaluateAll((a, x) => a.findIndex((c) => c.dataset.file === x), was); await trash(i); const mid = await row.locator('select').inputValue(); await undo();
  expect(was && mid === '' && (await row.locator('select').inputValue()) === was, `ADM-13 върнатата снимка е пак при своята стъпка (${was.slice(0, 10)} → „${mid}“ → ${(await row.locator('select').inputValue()).slice(0, 10)})`);
});
await step('ADM-17 „Върни“ и английският превод', async () => {
  const en = await get('/admin/api/recipes/qa-recipe-a/revisions'); const t = en.revisions.find((r) => r.action === 'translation'); const before = (await json('qa-recipe-a')).data.title;
  await ed('qa-recipe-a'); const btn = await page.locator(`[data-restore="${t?.rev}"]`).count();
  if (btn) { await page.locator(`[data-restore="${t.rev}"]`).click(); await page.locator('dialog[open]').getByRole('button', { name: 'Върни' }).click(); await page.waitForTimeout(2500); }
  const after = (await json('qa-recipe-a')).data.title; expect(!!t && !btn && after === before, `ADM-17 записът на превода не може да замени българската рецепта (бутони: ${btn}; „${before}“ → „${after}“)`);
});
await step('ADM-18 „Завърти наляво“', async () => {
  const sent = []; const on = (r) => { if (/\/rotate$/.test(r.url())) sent.push(r.postDataJSON().rotation); }; page.on('request', on); await ed('qa-one-photo'); const start = await page.evaluate(() => JSON.parse(document.getElementById('page-data').textContent).rot ?? {}); const a = Object.values(start)[0] ?? 0;
  await page.locator('.vcard .vimg').first().click(); await page.locator('dialog[open] [aria-label="Завърти наляво"]').click(); await page.waitForTimeout(2500);
  await page.locator('dialog[open] [aria-label="Завърти надясно"]').click(); await page.waitForTimeout(2500); page.off('request', on);
  expect(sent[0] === (a + 270) % 360 && sent[1] === a, `ADM-18 наляво = −90°, надясно = +90° (${a} → ${sent.join(' → ')})`);
});
await step('ADM-19 чужди промени и „Запази“', async () => {
  await ed('qa-recipe-b'); await trash(4); const p2 = await page.context().newPage(); await ed('qa-recipe-b', p2); await p2.locator('#photo-details > summary').click();
  const theirs = 'Описание от другия раздел ' + Date.now(); await p2.locator('.pcard').nth(1).getByLabel('Описание на снимката (alt)').fill(theirs); const s2 = await saveOn(p2);
  await page.getByLabel('Въведение').fill('моят текст'); await undo(); const s1 = await saveOn(page);
  expect(s2 === 200 && s1 === 409 && JSON.stringify((await json('qa-recipe-b')).data.photos).includes(theirs), `ADM-19 след „Отмени“: чуждото описание не се презаписва (запис: ${s1})`);
  await ed('qa-recipe-b'); await ed('qa-recipe-b', p2); const intro = 'Чуждо въведение ' + Date.now(); await p2.getByLabel('Въведение').fill(intro); await saveOn(p2);
  await page.locator('.vcard').nth(2).locator('[aria-label^="Направи снимка"]').click(); await page.locator('dialog[open]').getByRole('button', { name: 'Запиши моята подредба' }).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Кратко описание (до 240 знака)').fill('Моето кратко описание след конфликта.'); const s3 = await saveOn(page);
  expect(s3 === 409 && JSON.stringify(await json('qa-recipe-b')).includes(intro), `ADM-19 след конфликт в галерията: чуждият текст не се изтрива (запис: ${s3}; ${(await toastOf(page)).slice(0, 80)})`); await p2.close();
});
await step('ADM-20 незаписан избор на роля', async () => {
  await ed('qa-recipe-c'); await page.locator('#photo-details > summary').click(); const card = page.locator('.pcard').nth(2), f = await card.getAttribute('data-file'); const box = card.getByLabel(/Отделен герой/); await box.check();
  const w = page.waitForResponse((r) => r.url().endsWith('/photos/roles')); await page.locator('.vcard').nth(1).locator('[aria-label^="Направи снимка"]').click(); await w; await page.waitForTimeout(500);
  const s = await saveOn(page); const d = (await json('qa-recipe-c')).data; expect(s === 200 && d.hero === f, `ADM-20 незаписаният „Отделен герой“ остава след смяна на заглавната (${d.hero === f ? 'записан' : 'изгубен'})`);
});
const img = async (seed) => Buffer.from(await page.evaluate((n) => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); for (let i = 0; i < 40; i++) { x.fillStyle = `hsl(${(n * 47 + i * 31) % 360} 70% ${20 + (i * 13) % 60}%)`; x.fillRect((i * 137) % 900, (i * 89) % 600, 220, 160); } return c.toDataURL('image/png').split(',')[1]; }, seed), 'base64');
await step('ADM-12в действие в галерията и незаписан избор', async () => {
  await ed('qa-recipe-b'); await page.locator('#photo-details > summary').click(); const c = (await json('qa-recipe-b')).data.cover;
  const other = await page.locator('.pcard').evaluateAll((a, x) => a.findIndex((k) => k.dataset.file !== x), c); await page.locator('.pcard').nth(other).getByLabel('Заглавна снимка').check();
  const w = page.waitForResponse((r) => r.url().endsWith('/photos/roles')); await page.locator(`.vcard[data-file="${c}"]`).locator('.vbtn', { hasText: 'Заглавна' }).click(); await w; await page.waitForTimeout(400);
  await saveOn(page); const now = (await json('qa-recipe-b')).data.cover; expect(now === c, `ADM-12 натиснатата „Заглавна“ важи и след „Запази“ (${now === c})`);
});
await step('ADM-12г върнатото описание се пази като незаписано', async () => {
  await ed('qa-recipe-b'); await page.locator('#photo-details > summary').click(); const f = await page.locator('.vcard').nth(3).getAttribute('data-file'), txt = 'Описание преди изтриване ' + Date.now();
  await page.locator(`.pcard[data-file="${f}"]`).getByLabel('Описание на снимката (alt)').fill(txt); await trash(3); await saveOn(page); await undo(); await page.waitForTimeout(1900);
  const kept = await page.evaluate(() => localStorage.getItem('acs-draft:qa-recipe-b') || ''); expect((await alts(page)).includes(txt) && kept.includes(txt), `ADM-12 върнатото описание влиза в черновата (${kept.includes(txt)})`);
  await saveOn(page); expect(JSON.stringify((await json('qa-recipe-b')).data.photos).includes(txt), 'ADM-12 и се записва със следващия запис');
});
await step('ADM-13в снимка, преместена към друга стъпка, изтрита и върната', async () => {
  await ed('qa-recipe-a'); const sel = (n) => page.locator('#steps .rep-item').nth(n).locator('select'); const x = await sel(0).inputValue(); await sel(0).selectOption(''); await sel(1).selectOption(x);
  await trash(await page.locator('.vcard').evaluateAll((a, v) => a.findIndex((c) => c.dataset.file === v), x)); await undo(); const got = [await sel(0).inputValue(), await sel(1).inputValue()]; const st = await saveOn(page);
  expect(!!x && got[0] === '' && got[1] === x && st === 200, `ADM-13 снимката е само при новата си стъпка (${got.map((v) => v.slice(0, 8) || 'без').join(' / ')}; запис: ${st})`);
});
await step('ADM-22 презареждане след конфликт', async () => {
  await ed('qa-recipe-b'); const p2 = await page.context().newPage(); await ed('qa-recipe-b', p2); await p2.getByLabel('Въведение').fill('по-ново въведение ' + Date.now()); await saveOn(p2); await p2.close();
  const mine = 'Моят текст преди конфликта ' + Date.now(); await page.getByLabel('Въведение').fill(mine); const s = await saveOn(page); await page.reload({ waitUntil: 'load' });
  const d = page.locator('dialog[open]', { hasText: 'незаписани промени' }); await d.waitFor({ timeout: 5000 }).catch(() => {}); const t = (await d.count()) ? await d.innerText() : '';
  if (t) { await Promise.all([page.waitForEvent('load'), d.getByRole('button', { name: 'Върни промените' }).click()]); await page.waitForSelector('.vcard'); await page.waitForTimeout(700); }
  expect(s === 409 && /ВНИМАНИЕ/.test(t) && (await page.getByLabel('Въведение').inputValue()) === mine, `ADM-22 незаписаното се предлага с предупреждение и се връща („${t.slice(0, 60)}“)`);
  await page.evaluate(() => localStorage.clear());
});
await step('ADM-22б чернова след действия със снимки', async () => {
  await ed('qa-recipe-b'); const files = () => page.locator('.vcard').evaluateAll((a) => a.map((c) => c.dataset.file)); const old = await files(), mine = 'Чернова преди изтриване ' + Date.now(); await page.getByLabel('Въведение').fill(mine); await page.waitForTimeout(1800);
  const early = await page.evaluate(() => localStorage.getItem('acs-draft:qa-recipe-b')); await trash(2); const w = page.waitForResponse((r) => /photos\/layout$/.test(r.url())); await page.locator('.vcard').nth(1).focus(); await page.keyboard.press('Alt+ArrowLeft'); const moved = await Promise.race([w.then(() => true), page.waitForTimeout(4000).then(() => false)]); await page.waitForTimeout(500);
  const order = await files(), fresh = await page.evaluate(() => localStorage.getItem('acs-draft:qa-recipe-b')); expect(!!fresh && !JSON.parse(fresh).d.photos[old[2]], 'ADM-22 черновата се обновява след изтриване на снимка');
  await page.evaluate((x) => localStorage.setItem('acs-draft:qa-recipe-b', x), early); await page.evaluate((x) => { window.addEventListener('pagehide', () => localStorage.setItem('acs-draft:qa-recipe-b', x)); }, early); await page.reload({ waitUntil: 'load' });
  const d = page.locator('dialog[open]', { hasText: 'незаписани промени' }); await d.waitFor(); await Promise.all([page.waitForEvent('load'), d.getByRole('button', { name: 'Върни промените' }).click()]); await page.waitForSelector('.vcard'); await page.waitForTimeout(700); const st = await saveOn(page); const now = (await json('qa-recipe-b')).data;
  const on = Object.entries(now.photos).sort((a, b) => a[1].order - b[1].order).map((x) => x[0]); expect(st === 200 && now.intro === mine && JSON.stringify(on) === JSON.stringify(order), `ADM-22 стара чернова се записва без изтритата снимка и пази новия ред (запис: ${st}; преместена: ${moved}; ред: ${JSON.stringify(on) === JSON.stringify(order)})`);
  await page.evaluate(() => localStorage.clear());
});
await step('ADM-23 завъртане след замяна', async () => {
  const sent = []; const on = (r) => { if (/\/rotate$/.test(r.url())) sent.push(r.postDataJSON().rotation); }; await ed('qa-one-photo'); const png = await img(Date.now() % 997); await page.locator('#photo-details > summary').click(); page.on('request', on);
  const turn = async () => { const w = page.waitForResponse((r) => /\/rotate$/.test(r.url())); await page.getByRole('button', { name: 'Завърти на 90 градуса' }).first().click(); await w; await page.waitForTimeout(500); }; await turn(); if (sent[0] === 0) await turn();
  await page.locator('.vcard').first().locator('.vbtn', { hasText: 'Още' }).click(); const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.gal-menu button', { hasText: 'Замени снимката' }).click()]);
  await ch.setFiles({ name: 'zamyana.png', mimeType: 'image/png', buffer: png }); const w = page.waitForResponse((r) => /\/replace$/.test(r.url())); await page.locator('dialog[open] button', { hasText: 'Замени' }).click(); const st = (await w).status(); await page.waitForTimeout(800);
  await turn(); page.off('request', on); expect(st === 200 && sent.at(-1) === 90, `ADM-23 новата снимка започва от 0° (${sent.join(' → ')}; замяна: ${st})`);
});
await step('ADM-24 знак по снимка', async () => {
  const f = Object.keys((await json('qa-recipe-c')).data.photos)[0]; await open(`/admin/recipes/qa-recipe-c/watermark?file=${encodeURIComponent(f)}`, 'form[data-wm-image]'); const form = page.locator('form[data-wm-image]'); await form.locator('[name=opacity]').fill('0.33');
  const w = page.waitForRequest((r) => /\/watermark$/.test(r.url()) && r.method() === 'PUT'); await form.locator('[type=submit]').click(); const o = (await w).postDataJSON().override; await page.waitForTimeout(600);
  const saved = (await json('qa-recipe-c')).data.photos[f].wm; expect(o?.opacity === 0.33 && saved?.opacity === 0.33, `ADM-24 променената непрозрачност наистина се записва (${JSON.stringify(saved)})`);
});
await step('ADM-25 неуспешна смяна на роля на потребител', async () => {
  await open('/admin/users', '[data-user-role]'); const sel = page.locator('[data-user-role]').first(), was = await sel.inputValue(); await page.route(/\/admin\/api\/users\/\d+$/, (r) => r.fulfill({ status: 422, contentType: 'application/json', body: '{"error":"Проба: отказано."}' }));
  await sel.selectOption(was === 'viewer' ? 'editor' : 'viewer'); await page.waitForTimeout(500); expect((await sel.inputValue()) === was, `ADM-25 при отказ полето показва истинската роля (${was} / ${await sel.inputValue()})`);
});
await step('ADM-26 „Разказ в снимки“', async () => {
  await open('/admin/recipes/qa-recipe-a/story', '.story-row'); let puts = 0; const on = (r) => { if (r.method() === 'PUT' && /\/story$/.test(r.url())) puts++; }; page.on('request', on); const toast = () => page.locator('.toast').last().innerText().catch(() => '');
  await page.locator('#st-step-3').selectOption('1'); await page.locator('#st-step-4').selectOption('1'); await page.click('#story-save'); await page.waitForTimeout(600); const t1 = await toast(); expect(puts === 0 && /две снимки/.test(t1), `ADM-26 една стъпка при две снимки не се записва мълчаливо („${t1.slice(0, 60)}“)`);
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.story-row'); await page.locator('#st-alt-2').fill(''); const w = page.waitForResponse((r) => /\/story$/.test(r.url()) && r.request().method() === 'PUT'); await page.click('#story-save'); await w; await page.waitForTimeout(500);
  const t2 = await toast(); page.off('request', on); expect(/не може да е празно/.test(t2), `ADM-26 изтритото описание се съобщава („${t2.slice(0, 90)}“)`);
});
await step('ADM-27 „Изпълни дължимите сега“', async () => {
  await open('/admin/workflow', '[data-api$="/workflow/run-due"]'); await page.locator('[data-api$="/workflow/run-due"]').click(); await page.waitForTimeout(350); const t = await page.locator('.toast').last().innerText(); expect(/Няма дължими|Публикувани: \d/.test(t), `ADM-27 казва какво е станало („${t}“)`); await page.waitForTimeout(900);
});
await step('ADM-28 неуспешна редакция на кухня', async () => {
  await open('/admin/cuisines', '[data-cu-edit]'); await page.route(/\/admin\/api\/cuisines\/[a-z-]+$/, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 422, contentType: 'application/json', body: '{"error":"Проба: отказано."}' }) : r.continue()));
  await page.locator('[data-cu-edit]').first().click(); await page.locator('#ce-dbg').fill('Дълго описание, което не бива да се губи.'); await page.locator('dialog[open]').getByRole('button', { name: 'Запази' }).click(); await page.waitForTimeout(500);
  const left = (await page.locator('dialog[open] #ce-dbg').count()) ? await page.locator('#ce-dbg').inputValue() : ''; expect(/не бива да се губи/.test(left), `ADM-28 при отказ написаното остава в прозореца (${left ? 'остава' : 'изгубено'})`);
});
expectApiErrors([/^422 POST \/admin\/api\/(users\/\d+|cuisines\/[a-z-]+)$/, /^409 PUT \/admin\/api\/recipes\/qa-recipe-b$/, /^409 POST \/admin\/api\/recipes\/qa-recipe-b\/photos\/roles$/]);
await browser.close();
process.exit(summary('Намерени дефекти') ? 1 : 0);
