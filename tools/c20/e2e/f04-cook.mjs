// F04 „Продължи готвенето“: истинска двуезична рецепта с таймери, презареждане, нов браузър, втори език, два раздела, повреден и стар запис, завършване.
import { BASE, eq, ok, start } from './lib.mjs';
const R = 'agneshki-kar-s-bilkova-korichka', BG = `/bg/recepti/${R}/`, EN = `/en/recipes/${R}/`, KEY = `cook-session:guest:${R}`;
const t = await start('f04-cook');
const P = () => t.page, vis = (s) => P().locator(s).isVisible(), txt = async (s) => (await P().locator(s).first().textContent()).trim();
const stored = () => P().evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const stepNo = async () => Number(/\d+/.exec(await txt('.ck-progress'))[0]);
const sec = (s) => { const p = s.split(':').map(Number); return p.reduce((a, x) => a * 60 + x, 0); };
let timerSteps = [], total = 0, lines6 = [], S = 2; // S – стъпката, на която спираме: след втората и без пуснат таймер

await t.go(BG);
await t.step('без запис: няма лента, бутонът е „Режим готвене“', async () => { ok(!(await vis('[data-cook-resume]'))); ok(/готвене/i.test(await txt('.recipe-head [data-cook-open]'))); });
await t.step('спиране на друга стъпка, 6 порции, отметка, два таймера – единият на пауза', async () => {
  const d = await P().evaluate(() => JSON.parse(document.getElementById('cook-data').textContent)); total = d.steps.length;
  timerSteps = d.steps.flatMap((s, i) => (s.time ? [i] : [])); ok(timerSteps.length >= 2, 'рецептата трябва да има поне две стъпки с време'); while (timerSteps.slice(0, 2).includes(S)) S++; ok(S < total, 'няма свободна стъпка');
  await P().locator('.recipe-head [data-cook-open]').click(); ok(await vis('dialog.cook')); eq(await stepNo(), 1);
  await P().locator('.ck-close').click(); while (Number(await txt('[data-servings]')) < 6) await P().locator('[data-plus]').click();
  await P().locator('[data-ing] .ing-check').nth(1).check(); lines6 = await P().locator('[data-ing] .ing-text').allTextContents();
  await P().locator('[data-cook-open]').first().click();
  const goTo = async (i) => { for (let k = 0; k < 40 && (await stepNo()) !== i + 1; k++) { await P().keyboard.press((await stepNo()) < i + 1 ? 'ArrowRight' : 'ArrowLeft'); } };
  await goTo(timerSteps[0]); await P().locator('.ck-page:not(.is-old) .ck-start').click();
  await goTo(timerSteps[1]); await P().locator('.ck-page:not(.is-old) .ck-start').click();
  ok(await P().evaluate(async () => { const b = document.querySelector('.ck-page:not(.is-old) .ck-start'), n = b.firstChild; await new Promise((r) => setTimeout(r, 1500)); return b.firstChild === n; }), 'бутонът „Пауза“ не бива да се преписва, докато таймерът тече (Safari губи докосването)'); await P().locator('.ck-page:not(.is-old) .ck-start').click();
  await goTo(S); const s = await stored(); eq(s.step, S); eq(s.servings, 6); eq(s.checks, [1]); ok(s.timers[timerSteps[0]].end > Date.now()); eq(s.timers[timerSteps[1]].end, undefined); await t.shot('dialog');
});
let paused, endAt;
await t.step('презареждане: лентата показва стъпката, порциите и двата таймера; прозорецът не се отваря сам', async () => {
  const s = await stored(); paused = s.timers[timerSteps[1]].left; endAt = s.timers[timerSteps[0]].end;
  await P().reload(); await P().locator('[data-cook-resume]').waitFor({ state: 'visible' });
  ok(!(await P().locator('dialog.cook[open]').count())); ok(new RegExp(`стъпка ${S + 1} от`).test(await txt('[data-resume-lead]')) && /6 порции/.test(await txt('[data-resume-lead]')), await txt('[data-resume-lead]'));
  ok(/на пауза/.test(await txt('[data-resume-timers]'))); eq(await txt('[data-resume-go]'), `Продължи от стъпка ${S + 1}`); eq(await txt('.recipe-head [data-cook-open]'), `Продължи от стъпка ${S + 1}`); await t.shot('bar');
});
await t.step('затворен и отворен браузър: точната стъпка, количества, отметки, срок и остатък', async () => {
  await t.reopen(); await t.go(BG); await P().locator('[data-resume-go]').click(); eq(await stepNo(), S + 1);
  eq(await txt('[data-servings]'), '6'); eq(await P().locator('[data-ing] .ing-text').allTextContents(), lines6); eq(await P().locator('[data-ing] .ing-check:checked').count(), 1);
  const s = await stored(); eq(s.timers[timerSteps[0]].end, endAt, 'крайният момент'); eq(s.timers[timerSteps[1]].left, paused, 'остатъкът');
  await P().locator('.ck-running').click(); const shown = sec(await txt('.ck-page:not(.is-old) .ck-clock')); ok(Math.abs(shown - (endAt - Date.now()) / 1000) <= 2, `показва ${shown} s`);
});
await t.step('английската страница продължава същото готвене на английски', async () => {
  await P().locator('.ck-close').click(); await t.go(EN); await P().locator('[data-resume-go]').waitFor({ state: 'visible' });
  const n = timerSteps[0] + 1; eq(await txt('[data-resume-go]'), `Continue from step ${n}`); await P().locator('[data-resume-go]').click(); eq(await stepNo(), n);
  ok(!/[Ѐ-ӿ]/.test(await txt('.ck-page:not(.is-old) .ck-text')), 'кирилица в английската стъпка'); eq(await txt('[data-servings]'), '6'); await t.shot('en'); await P().locator('.ck-close').click();
});
await t.step('два раздела: отметка и таймер от единия се виждат в другия; сигналът е един', async () => {
  const a = P(), b = await t.context.newPage(); await b.goto(BASE + BG);
  for (const p of [a, b]) await p.evaluate(() => { window.__rings = 0; navigator.vibrate = () => { window.__rings++; return true; }; });
  await a.locator('[data-resume-go]').click(); await b.locator('[data-resume-go]').click();
  await a.evaluate(() => { const c = document.querySelectorAll('[data-ing] .ing-check')[3]; c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await b.waitForFunction(() => document.querySelectorAll('[data-ing] .ing-check')[3].checked);
  // работещият таймер изтича след 1,2 s – в записа, както ако е минало времето
  await a.evaluate(([k, i]) => { const s = JSON.parse(localStorage.getItem(k)); s.timers[i].end = Date.now() + 1200; s.at = Date.now() + 1; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, timerSteps[0]]);
  await b.evaluate(([k]) => window.dispatchEvent(new StorageEvent('storage', { key: k })), [KEY]); await a.evaluate(([k]) => window.dispatchEvent(new StorageEvent('storage', { key: k })), [KEY]);
  await a.waitForTimeout(3000); const r = [await a.evaluate(() => window.__rings), await b.evaluate(() => window.__rings)]; eq(r[0] + r[1], 1, 'сигнали общо');
  const s = await stored(); eq(s.timers[timerSteps[0]].up, true); await b.close();
});
await t.step('таймерът изтича, докато страницата е затворена: казва го при отваряне', async () => {
  await P().evaluate(([k, i]) => { const s = JSON.parse(localStorage.getItem(k)); s.timers[i] = { total: 60, left: 60, end: Date.now() - 5000 }; window.__s = JSON.stringify(s); }, [KEY, timerSteps[0]]);
  const s = await P().evaluate(() => window.__s); await P().goto(BASE + '/bg/recepti/'); await P().evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, s]); await t.go(BG);
  await P().waitForFunction(() => /времето изтече/.test(document.querySelector('[data-resume-timers]').textContent));
});
await t.step('друга рецепта има свой запис и не пипа този', async () => {
  const before = await P().evaluate((k) => localStorage.getItem(k), KEY); await t.go('/bg/recepti/kozunak/'); ok(!(await vis('[data-cook-resume]'))); await P().locator('.recipe-head [data-cook-open]').click(); await P().keyboard.press('ArrowRight'); await P().locator('.ck-close').click();
  eq(await P().evaluate((k) => localStorage.getItem(k), KEY), before); ok(await P().evaluate(() => !!localStorage.getItem('cook-session:guest:kozunak')));
});
await t.step('променена рецепта: предупреждение и продължаване от същата стъпка на новото ѝ място; изчезнала стъпка – само отначало', async () => {
  await P().evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.rev = 'old'; s.keys = ['махната', ...s.keys]; s.step = 5; localStorage.setItem(k, JSON.stringify(s)); }, KEY); await t.go(BG);
  ok(/променена/.test(await txt('[data-resume-lead]'))); eq(await txt('[data-resume-go]'), 'Продължи от стъпка 5'); await t.shot('changed'); await P().locator('[data-resume-go]').click(); eq(await stepNo(), 5); eq(await P().locator('[data-ing] .ing-check:checked').count(), 0); await P().locator('.ck-close').click();
  const s = await stored(); await P().goto(BASE + '/bg/recepti/'); await P().evaluate(([k, x]) => localStorage.setItem(k, JSON.stringify({ ...x, rev: 'old', keys: x.keys.map((v, i) => (i === x.step ? 'друга' : v)) })), [KEY, s]); await t.go(BG);
  ok(!(await vis('[data-resume-go]'))); ok(await vis('[data-resume-restart]')); await P().locator('.recipe-head [data-cook-open]').click(); ok(!(await P().locator('dialog.cook[open]').count()), 'не трябва да отваря грешна стъпка');
});
await t.step('повреден запис: страницата работи и го изтрива', async () => { await P().evaluate((k) => localStorage.setItem(k, '{"v":1,"id":'), KEY); await P().goto(BASE + '/bg/recepti/'); await t.go(BG); ok(!(await vis('[data-cook-resume]'))); await P().evaluate((k) => localStorage.setItem(k, '{"v":1,"id":"x"}'), KEY); await P().goto(BASE + '/bg/recepti/'); await t.go(BG); eq(await P().evaluate((k) => localStorage.getItem(k), KEY), null); });
await t.step('завършване: пита при работещ таймер, после изтрива записа; „Затвори“ не завършва', async () => {
  await P().locator('.recipe-head [data-cook-open]').click(); for (let i = 1; i <= timerSteps[0]; i++) await P().keyboard.press('ArrowRight'); await P().locator('.ck-page:not(.is-old) .ck-start').click();
  await P().keyboard.press('Escape'); ok((await stored()).step === timerSteps[0], 'Escape пази'); await P().locator('[data-resume-go]').click(); for (let i = timerSteps[0] + 1; i < total; i++) await P().keyboard.press('ArrowRight');
  eq(await txt('.ck-next'), 'Завърши'); await P().locator('.ck-next').click(); eq(await txt('.ck-next'), 'Завърши и спри таймерите'); ok(await vis('dialog.cook')); await P().locator('.ck-next').click();
  ok(!(await vis('dialog.cook'))); eq(await stored(), null); ok(!(await vis('[data-cook-resume]')));
});
await t.step('„Започни отначало“ чисти отметките и таймерите', async () => {
  await P().locator('.recipe-head [data-cook-open]').click(); await P().keyboard.press('ArrowRight'); await P().locator('.ck-close').click(); await P().locator('[data-ing] .ing-check').first().check(); await P().locator('[data-resume-restart]').click();
  eq(await stepNo(), 1); const s = await stored(); eq(s.checks, []); eq(s.timers, {}); await P().locator('.ck-close').click(); await P().locator('[data-resume-finish]').click(); eq(await stored(), null);
});
await t.step('начална страница: картата „Продължете готвенето“ води към рецептата и изчезва след „Завърши“', async () => {
  for (const [home, rec, title] of [['/bg/', BG, 'Продължете готвенето'], ['/en/', EN, 'Continue cooking']]) {
    await t.go(rec); if (await vis('[data-resume-go]')) await P().locator('[data-resume-go]').click(); else await P().locator('.recipe-head [data-cook-open]').click(); await P().keyboard.press('ArrowRight'); await P().locator('.ck-close').click();
    await t.go(home); await P().locator('[data-home-resume]').waitFor({ state: 'visible' }); eq(await txt('.home-kitchen-title'), title); const a = P().locator('[data-home-resume-list] a').first(); eq(await a.getAttribute('href'), rec); await t.shot(`home${home.replaceAll('/', '-')}`); await a.click(); await P().waitForURL('**' + rec);
  }
  await P().locator('[data-resume-finish]').click(); await t.go('/bg/'); eq(await P().locator(`[data-home-resume-list] a[href="${BG}"]`).count(), 0);
});
await t.step('фон: след 5 минути скрит раздел показва реално изминалото време; екранът се освобождава при затваряне', async () => {
  const p = await t.context.newPage(); await p.addInitScript(() => { window.__lock = []; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { window.__lock.push('on'); return { release: async () => { window.__lock.push('off'); } }; } }, configurable: true }); });
  await p.clock.install({ time: new Date('2026-12-25T10:00:00Z') }); await p.goto(BASE + BG); await p.locator('.recipe-head [data-cook-open]').click(); await p.clock.runFor(500);
  for (let i = 0; i < timerSteps[0]; i++) { await p.keyboard.press('ArrowRight'); await p.clock.runFor(400); }
  const now = async () => sec((await p.locator('.ck-page:not(.is-old) .ck-clock').textContent()).trim()); const total0 = await now(); await p.locator('.ck-page:not(.is-old) .ck-start').click();
  await p.clock.fastForward(300_000); await p.clock.runFor(500); const left = await now(); ok(Math.abs(total0 - 300 - left) <= 2 || left === 0 && total0 <= 300, `от ${total0} до ${left}`);
  await p.locator('.ck-close').click(); await p.clock.runFor(300); const l = await p.evaluate(() => window.__lock); eq(l.at(-1), 'off'); eq(l.filter((x) => x === 'on').length, l.filter((x) => x === 'off').length); await p.locator('[data-resume-finish]').click(); await p.close(); eq(await stored(), null);
});
await t.step('профили: гост, първи и втори потребител не виждат записите си един на друг; изход оставя записа при профила', async () => {
  let me = { id: 101, displayName: 'Тест А' }; await t.context.route('**/api/account/**', (r) => (r.request().url().endsWith('/logout') ? r.fulfill({ json: { ok: true } }) : r.fulfill({ json: { user: me } })));
  const url = new URL(BASE); const sign = (on) => (on ? t.context.addCookies([{ name: 'mstate', value: '1', domain: url.hostname, path: '/' }]) : t.context.clearCookies({ name: 'mstate' }));
  const cookTo = async (n) => { await t.go(BG); await P().locator('.recipe-head [data-cook-open]').click(); while ((await stepNo()) < n) await P().keyboard.press('ArrowRight'); await P().locator('.ck-close').click(); };
  await cookTo(2); await sign(true); await t.go(BG); await P().waitForTimeout(300); ok(!(await vis('[data-cook-resume]')), 'профилът вижда записа на госта'); await cookTo(3);
  ok(await P().evaluate((r) => !!localStorage.getItem('cook-session:u101:' + r), R)); me = { id: 102, displayName: 'Тест Б' }; await t.go(BG); await P().waitForTimeout(300); ok(!(await vis('[data-cook-resume]')), 'вторият профил вижда записа на първия');
  me = { id: 101, displayName: 'Тест А' }; await t.go(BG); await P().locator('[data-resume-go]').waitFor({ state: 'visible' }); eq(await txt('[data-resume-go]'), 'Продължи от стъпка 3');
  await P().evaluate(() => document.dispatchEvent(new CustomEvent('account:change', { detail: null }))); await P().waitForFunction(() => /2/.test(document.querySelector('[data-resume-go]').textContent)); await sign(false); await t.go(BG); eq(await txt('[data-resume-go]'), 'Продължи от стъпка 2');
  await t.context.unroute('**/api/account/**'); await P().evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('cook-session:')) localStorage.removeItem(k); });
});
await t.step('без достъп до хранилището: работи до затваряне и го казва', async () => {
  await t.context.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError'); }; }); await t.go(BG); await P().locator('.recipe-head [data-cook-open]').click(); await P().keyboard.press('ArrowRight'); await P().keyboard.press('ArrowRight'); await P().locator('.ck-close').click();
  ok(/не позволява запис/.test(await txt('[data-actions-status]'))); await P().locator('[data-resume-go]').click(); eq(await stepNo(), 3);
});
await t.step('телефон 390 px: лентата и прозорецът не преливат, бутоните са поне 44 px', async () => {
  await P().setViewportSize({ width: 390, height: 844 }); await P().locator('.ck-close').click(); await t.shot('phone');
  ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth)); for (const b of await P().locator('[data-cook-resume] button').all()) if (await b.isVisible()) ok((await b.boundingBox()).height >= 44);
});
await t.step('смяна на езика пази порциите; адресът остава чист', async () => {
  await P().evaluate(() => localStorage.clear()); await P().setViewportSize({ width: 1280, height: 900 }); await t.go(BG); const base = Number(await txt('[data-servings]')); for (let i = base; i < 24; i++) await P().locator('[data-plus]').click();
  await P().locator('[data-lang-switch] a[data-lang="en"]').first().click(); await P().waitForURL(`**${EN}`); await P().waitForFunction(() => document.querySelector('[data-servings]').textContent === '24'); eq(new URL(P().url()).search, '');
  while (Number(await txt('[data-servings]')) > base) await P().locator('[data-minus]').click(); await P().locator('[data-lang-switch] a[data-lang="bg"]').first().click(); await P().waitForURL(`**${BG}`); eq(Number(await txt('[data-servings]')), base);
});
await t.end();
