// F20: „Контрол на качеството“ в истинска, изолирана администрация (tools/c20/cms-e2e.sh). Потребителите и счупената рецепта са измислени.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { BASE, BROWSER, eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'), Q = '/admin/quality', PW = process.env.E2E_PW, API = '/admin/api/quality';
const t = await start('f20-quality', { acceptDownloads: true, colorScheme: 'light' }), P = () => t.page;
const login = async (page, email) => { await page.goto(`${BASE}/admin/login`); await page.locator('[name=email]').fill(email); await page.locator('[name=password]').fill(PW); await Promise.all([page.waitForURL((u) => !u.pathname.includes('/login')), page.locator('main [type=submit]').click()]); };
// CSP на администрацията забранява вграден код: axe се слага през отделен свят на Playwright (evaluate), не като <script>
const axe = async (name) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' ')}`)), [], `axe (${name})`); };
const finish = async () => { await P().waitForFunction(() => document.querySelector('[data-quality-progress]')?.hidden && document.readyState === 'complete', null, { timeout: 120_000 }); };
const status = async () => (await t.context.request.get(`${BASE}${API}/status`)).json(); // не през страницата: тя се презарежда сама в края
const done = async (id) => { for (let i = 0; i < 400; i++) { const s = await status(); if (!s.active && s.last?.id >= id) break; await new Promise((r) => setTimeout(r, 300)); } await P().waitForTimeout(1500); await P().goto(BASE + Q); await finish(); };

await t.step('без вход: екранът води към входа, данните и пускането се отказват', async () => {
  await t.go(Q); ok(P().url().includes('/admin/login'), P().url());
  for (const [m, p] of [['GET', 'status'], ['GET', 'export.csv'], ['POST', 'run'], ['POST', 'cancel']]) eq((await t.context.request.fetch(`${BASE}${API}/${p}`, { method: m, data: m === 'POST' ? {} : undefined, headers: { origin: BASE } })).status(), 401, p);
});
await t.step('наблюдател: вижда екрана, но без бутони, а сървърът отказва пускане', async () => {
  await login(P(), 'viewer@example.invalid'); await t.go(Q); await P().getByRole('heading', { name: 'Контрол на качеството' }).waitFor(); eq(await P().locator('[data-quality-run], [data-quality-cancel]').count(), 0);
  const csrf = await P().locator('meta[name=csrf-token]').getAttribute('content'); eq((await t.context.request.post(`${BASE}${API}/run`, { data: {}, headers: { origin: BASE, 'x-csrf-token': csrf } })).status(), 403);
  await P().getByRole('button', { name: 'Изход' }).click(); await P().waitForURL(/login/);
});
await t.step('собственик: празно състояние и пускане с клавиатура; напредък и отзивчива администрация', async () => {
  await login(P(), 'owner@example.invalid'); await t.go(Q); await P().getByText('Още няма успешна проверка').waitFor();
  const full = P().getByRole('button', { name: 'Пълна проверка' }); await full.focus(); await P().keyboard.press('Enter');
  await P().locator('[data-quality-stage]', { hasText: /Проверка \d+ от \d+/ }).waitFor(); ok(await full.isHidden(), 'докато върви, няма второ пускане');
  const s = Date.now(); eq((await t.context.request.get(`${BASE}/admin/recipes`)).status(), 200); ok(Date.now() - s < 5000, `списъкът с рецепти отговори за ${Date.now() - s} ms`);
  await P().getByText('Последна успешна').waitFor({ timeout: 120_000 }); await finish();
});
await t.step('редът от истинския валидатор: причина, доказателство, очаквано, реално, ключ и връзка към редакция; чуждият текст е само текст', async () => {
  await P().getByLabel('Рецепта (адрес)').fill('proba-loshi'); await P().getByLabel('Модул').selectOption('recipes'); await P().getByRole('button', { name: 'Филтрирай' }).click(); await P().waitForURL(/slug=proba-loshi/);
  const row = P().locator('.q-issues tbody tr', { hasText: 'Непозната мерна единица' }); await row.waitFor(); await row.locator('summary').click(); const text = await row.innerText();
  for (const x of ['Доказана грешка', 'Доказателство', 'Очаквано', 'Реално', 'Ключ', '=ведра', '<b>проба</b>']) ok(text.includes(x), `липсва „${x}“`); eq(await P().locator('.q-issues img, .q-issues b').count(), 0);
  await row.getByRole('link', { name: /Към редакция/ }).click(); await P().waitForURL(/\/admin\/recipes\/proba-loshi-edinitsi\/edit/); await t.go(Q);
});
await t.step('филтри по тежест, вид, език и период; празен резултат', async () => {
  for (const [label, v, text] of [['Тежест', 'warning', 'Предупреждение'], ['Вид', 'suspect', 'Съмнение']]) { await t.go(Q); await P().getByLabel(label, { exact: true }).selectOption(v); await P().getByRole('button', { name: 'Филтрирай' }).click(); await P().waitForURL(new RegExp(`=${v}`)); const n = await P().locator('.q-issues tbody tr').count(); ok(n > 0); eq(await P().locator('.q-issues tbody tr', { hasText: text }).count(), n, label); }
  await t.go(`${Q}?lang=en`); ok(await P().locator('.q-issues tbody tr').count() >= 1, 'английски'); await t.go(`${Q}?to=2020-01-01`); await P().getByText('Няма проблеми с тези филтри.').waitFor(); await P().getByRole('link', { name: 'Изчисти' }).click(); await P().waitForURL((u) => !u.search);
});
await t.step('износ: CSV без формули и JSON без „<“', async () => {
  await t.go(`${Q}?slug=proba-loshi`); const get = async (name) => { const [d] = await Promise.all([P().waitForEvent('download'), P().getByRole('link', { name, exact: true }).click()]); return fs.readFileSync(await d.path(), 'utf8'); };
  const csv = await get('CSV'), json = await get('JSON'); ok(csv.includes('proba-loshi-edinitsi')); ok(!/(^|,|\n)"[=+@-]/.test(csv), 'клетка, която започва като формула'); ok(!json.includes('<')); ok(JSON.parse(json).issues.length > 0);
});
await t.step('повторение само за променените: нищо не се чете наново и няма дублиране', async () => {
  await t.go(Q); const before = await P().locator('[data-quality-total]').innerText(), { last } = await status(); await P().getByRole('button', { name: 'Провери само променените' }).click(); await done(last.id + 1);
  ok((await P().locator('main').innerText()).includes('рецепти 0 от'), 'рецептите са от кеша'); eq(await P().locator('[data-quality-total]').innerText(), before);
});
await t.step('прекратяване: спира, казва го и резултатите остават от последната успешна', async () => {
  const before = await P().locator('[data-quality-total]').innerText(), { last } = await status(); await P().getByLabel(/И сходни кадри/).check(); await P().getByRole('button', { name: 'Пълна проверка' }).click(); const stop = P().getByRole('button', { name: 'Прекрати проверката' }); await stop.waitFor(); await stop.click();
  await done(last.id + 1); await P().getByText(/е прекратена/).waitFor(); eq(await P().locator('[data-quality-total]').innerText(), before);
});
await t.step('история и сравнение; страница на проверка с обхвата', async () => {
  await P().getByRole('button', { name: 'Сравни' }).click(); await P().waitForURL(/compare/); await P().getByRole('heading', { name: /Нови \(0\)/ }).waitFor(); await P().getByRole('heading', { name: /Изчезнали \(0\)/ }).waitFor();
  await t.go(`${Q}/runs/1`); await P().getByText('Валидатор на рецептите').waitFor(); await P().getByText('пропуснато').first().waitFor(); eq((await P().goto(`${BASE}${Q}/runs/999`)).status(), 404); await t.go(Q);
});
await t.step('320–1440 px без странично превъртане; светла и тъмна тема; axe; фокус', async () => {
  for (const w of [320, 390, 768, 1024, 1440]) { await P().setViewportSize({ width: w, height: 900 }); await P().waitForTimeout(80); eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${w} px`); if (w === 390) { await axe('телефон'); await t.shot('phone', { fullPage: false }); await P().locator('#problemi').scrollIntoViewIfNeeded(); await t.shot('phone-list'); } }
  await P().evaluate(() => scrollTo(0, 0)); await axe('светла'); await t.shot('desktop'); await P().emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await P().waitForTimeout(150); await axe('тъмна'); await t.shot('dark');
  await P().getByRole('button', { name: 'Провери само променените' }).focus(); await P().keyboard.press(BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab'); ok(await P().evaluate(() => { const e = document.activeElement; return e !== document.body && (getComputedStyle(e).outlineStyle !== 'none'); }), 'видим фокус');
});
await t.end();
