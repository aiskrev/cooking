// Сценарий E (§29): шаблон → внос (CSV, ZIP със снимки) → редакция → износ → повторен внос, проверка на кирилицата.
// Сценарий F: резервно копие → проверка → промяна → възстановяване. PHASE=2 се пуска след ПРЕСЪЗДАВАНЕ на контейнера и проверява, че всичко е останало.
// Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { launch, newPage, login, expect, summary, BASE, makePng, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const PHASE = process.env.PHASE || '1';
const STATE = `${OUT}/ef-state-r${RUN}.json`;
const tag = `${RUN}${Date.now().toString(36).slice(-4)}`;
const browser = await launch();
const { ctx, page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/ef-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const dlg = () => page.locator('dialog[open]');
const toast = (re) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: 30000 }).then(() => true, () => false);
const get = async (u) => (await ctx.request.get(BASE + u));
const recipe = async (slug) => (await (await get(`/admin/api/recipes/${slug}`)).json());
const go = (u) => page.goto(BASE + u, { waitUntil: 'load' });
const download = async (locator) => { const [d] = await Promise.all([page.waitForEvent('download'), locator.click()]); return { name: d.suggestedFilename(), buf: fs.readFileSync(await d.path()) }; };
function zip(files) {
  const parts = [], cd = []; let off = 0;
  for (const f of files) {
    const name = Buffer.from(f.name), data = Buffer.from(f.data), comp = zlib.deflateRawSync(data), crc = zlib.crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
    parts.push(lh, name, comp);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(off, 42);
    cd.push(ch, name); off += 30 + name.length + comp.length;
  }
  const cdBuf = Buffer.concat(cd), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdBuf, end]);
}
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); }
}

await login(page);
const state = PHASE === '2' ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};

if (PHASE === '1') {
  const csvSlug = `vnos-csv-${tag}`, zipSlug = `vnos-zip-${tag}`;
  await section('E1 CSV шаблон и внос', async () => {
    await go('/admin/import');
    const tpl = await download(page.getByRole('link', { name: 'Свали шаблон (CSV)' }));
    const text = tpl.buf.toString('utf8');
    expect(tpl.name.endsWith('.csv') && text.includes('primer-supa') && text.includes('Супи'), `шаблонът се сваля и кирилицата е четима (${tpl.name})`);
    await page.locator('#file').setInputFiles({ name: 'moi.csv', mimeType: 'text/csv', buffer: Buffer.from(text.replace('primer-supa', csvSlug).replace('Пример: супа', `Внесена супа ${tag}`), 'utf8') });
    const form = page.locator('[data-import-form]');
    await form.getByRole('button', { name: 'Сух преглед' }).click();
    expect(await toast(/1 за създаване/), 'сухият преглед казва, че ще се създаде 1 рецепта');
    expect((await get(`/admin/api/recipes/${csvSlug}`)).status() === 404, 'сухият преглед не пише нищо');
    await form.getByRole('button', { name: 'Внеси като чернови' }).click();
    await dlg().getByRole('button', { name: 'Внеси' }).click();
    expect(await toast(/Създадени чернови: 1/), 'вносът създава черновата');
    const r = await recipe(csvSlug);
    expect(r.data.title === `Внесена супа ${tag}` && r.data.publication === 'draft' && r.data.ingredients[0].items.length === 3 && r.data.steps.length === 2, 'полетата, съставките и стъпките са внесени точно');
  });

  await section('E2 ZIP със снимки', async () => {
    const data = { ...(await recipe(csvSlug)).data, title: `Внесена със снимки ${tag}`, photos: {} };
    const pkg = zip([
      { name: `${zipSlug}/recipe.json`, data: JSON.stringify({ data, body: 'Увод на внесената рецепта – ЮЖ щ ь „кавички“.', order: ['b.png', 'a.png'], cover: 'a.png' }) },
      { name: `${zipSlug}/photos/a.png`, data: makePng(900, 600, 611 + Number(RUN)) },
      { name: `${zipSlug}/photos/b.png`, data: makePng(900, 600, 622 + Number(RUN)) },
    ]);
    await go('/admin/import');
    await page.locator('#zipf').setInputFiles({ name: 'paket.zip', mimeType: 'application/zip', buffer: pkg });
    const form = page.locator('[data-zip-form]');
    await form.getByRole('button', { name: 'Сух преглед' }).click();
    expect(await toast(/1 за създаване/), 'сухият преглед на ZIP намира рецептата');
    await form.getByRole('button', { name: 'Внеси като чернови' }).click();
    await dlg().getByRole('button', { name: 'Внеси' }).click();
    expect(await toast(/Създадени чернови: 1/), 'ZIP вносът създава черновата');
    const m = await (await get(`/admin/api/recipes/${zipSlug}/photos`)).json();
    const r = await recipe(zipSlug);
    expect(m.items.length === 2 && r.data.cover === m.items[1].file && r.body.includes('„кавички“'), `двете снимки, редът, заглавната и текстът са запазени (${m.items.length})`);
  });

  await section('E3 редакция, износ и повторен внос', async () => {
    await go(`/admin/recipes/${csvSlug}/edit`);
    await page.waitForSelector('#save-btn');
    await page.getByLabel('Въведение').fill(`Редактирано след внос – ${tag}. Ягоди, щрудел и „кавички“.`);
    await page.click('#save-btn');
    expect(await toast(/Запазено/), 'внесената рецепта се редактира и записва');
    await go('/admin/import');
    const all = await download(page.getByRole('link', { name: 'Свали всички рецепти (JSON)' }));
    const json = JSON.parse(all.buf.toString('utf8'));
    const mine = json.recipes.find((x) => x.slug === csvSlug);
    expect(json.count === json.recipes.length && mine?.data.intro.includes('щрудел') && !all.buf.toString('utf8').includes('�'), `износът съдържа ${json.count} рецепти и кирилицата е запазена`);
    const copy = `${csvSlug}-kopie`;
    await page.locator('#fmt').selectOption('json');
    await page.locator('#txt').fill(JSON.stringify([{ ...mine, slug: copy, data: { ...mine.data, title: mine.data.title + ' (копие)' } }]));
    const form = page.locator('[data-import-form]');
    await form.getByRole('button', { name: 'Сух преглед' }).click();
    await toast(/1 за създаване/);
    await form.getByRole('button', { name: 'Внеси като чернови' }).click();
    await dlg().getByRole('button', { name: 'Внеси' }).click();
    expect(await toast(/Създадени чернови: 1/), 'изнесеното се внася обратно');
    const back = await recipe(copy);
    expect(back.data.intro === mine.data.intro && JSON.stringify(back.data.ingredients) === JSON.stringify(mine.data.ingredients), 'обиколката износ → внос не губи данни');
  });

  await section('F резервно копие, промяна и възстановяване', async () => {
    const before = await recipe('qa-recipe-a');
    const photos = (await (await get('/admin/api/recipes/qa-recipe-a/photos')).json()).items.map((i) => i.file);
    await go('/admin/backups');
    const rows = () => page.locator('tr:has([data-backup-verify])');
    const n = await rows().count();
    await page.getByRole('button', { name: 'Направи копие' }).click();
    expect(await toast(/създадено и проверено/), 'копието се създава и проверява');
    await page.waitForTimeout(1500);
    await go('/admin/backups');
    expect((await rows().count()) === n + 1, 'копието се вижда в историята');
    const name = await rows().first().locator('[data-backup-verify]').getAttribute('data-backup-verify');
    await rows().first().locator('[data-backup-verify]').click();
    expect(await toast(/Копието е цяло/), '„Провери цялостта“ потвърждава копието');
    await go('/admin/recipes/qa-recipe-a/edit');
    await page.waitForSelector('#save-btn');
    await page.getByLabel('Въведение').fill(`Промяна след копието ${tag}. Второ изречение.`);
    await page.click('#save-btn');
    await toast(/Запазено/);
    expect((await recipe('qa-recipe-a')).data.intro.includes(tag), 'рецептата е променена след копието');
    await go('/admin/backups');
    await page.locator(`[data-backup-restore="${name}"]`).click();
    await dlg().getByRole('button', { name: 'Продължи' }).click();
    await dlg().locator('input').fill(name);
    await dlg().getByRole('button', { name: 'Възстанови' }).click();
    expect(await toast(/Възстановително копие/), 'възстановяването приключва и прави възстановително копие');
    await page.waitForTimeout(2000);
    const after = await recipe('qa-recipe-a');
    const photosAfter = (await (await get('/admin/api/recipes/qa-recipe-a/photos')).json()).items.map((i) => i.file);
    expect(after.data.intro === before.data.intro, 'съдържанието от копието е върнато');
    expect(JSON.stringify(photosAfter) === JSON.stringify(photos), 'снимките и редът им са същите');
    expect((await recipe(csvSlug)).data?.intro?.includes('щрудел'), 'рецептите, внесени преди копието, са налични');
    Object.assign(state, { name, intro: before.data.intro, photos, csvSlug, zipSlug });
  });
  fs.writeFileSync(STATE, JSON.stringify(state));
} else {
  await section('F след пресъздаване на контейнера', async () => {
    expect((await recipe('qa-recipe-a')).data.intro === state.intro, 'възстановеното съдържание е запазено след пресъздаване на контейнера');
    const photos = (await (await get('/admin/api/recipes/qa-recipe-a/photos')).json()).items.map((i) => i.file);
    expect(JSON.stringify(photos) === JSON.stringify(state.photos), 'снимките и редът им са запазени');
    expect((await recipe(state.csvSlug)).data?.intro?.includes('щрудел') && (await (await get(`/admin/api/recipes/${state.zipSlug}/photos`)).json()).items.length === 2, 'внесените рецепти и снимките им са запазени');
    await go('/admin/backups');
    expect((await page.locator(`[data-backup-verify="${state.name}"]`).count()) === 1, 'копието остава в историята');
    await page.locator(`[data-backup-verify="${state.name}"]`).click();
    expect(await toast(/Копието е цяло/), 'копието остава цяло');
    const img = await get(`/admin/media/card/qa-recipe-a/${state.photos[0]}`);
    expect(img.status() === 200, `снимката се отваря (${img.status()})`);
  });
}

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([]);
const failed = summary(`Сценарии E и F (фаза ${PHASE}), изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/ef-run${RUN}-p${PHASE}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
