// F15 „Приготви цялото меню“ (и T05): три ястия за 19:00 с една и с две фурни, конфликт, цикъл, предния ден, „Готово“, „Закъснявам“,
// таймери, рестарт, промяна след започване, списък за пазаруване без дублиране с менюто, повреден запис, клавиатура, размери, axe.
import { BASE, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f15-plan', { bypassCSP: false });
const P = () => t.page, loc = (s, o) => P().locator(s, o), txt = async (s) => (await loc(s).first().innerText()).trim();
const URL_BG = '/bg/plan-za-gotvene/', [SALAD, MAIN, SWEET] = ['aguachile-verde-s-hrupkava-tostada', 'agneshki-kar-s-bilkova-korichka', 'tart-taten-s-yabalki'];
const SERVE = '2026-12-29T19:00';
const state = () => P().evaluate(() => JSON.parse(localStorage.getItem('cooking-plan') ?? 'null'));
const minute = (local) => P().evaluate((v) => Math.floor(new Date(v).getTime() / 60000), local);
const at = (s) => P().clock.setFixedTime(new Date(s));
const list = () => P().evaluate(() => JSON.parse(localStorage.getItem('shopping-list') ?? '[]').map((e) => e.id).sort());
const openGroups = () => loc('[data-pl-group]').evaluateAll((l) => l.forEach((d) => { d.open = true; }));
const kitchen = async (name, value) => { const i = loc(`[data-pl-kitchen] [name="${name}"]`); await i.fill(String(value)); await i.dispatchEvent('change'); };
const axe = async (n) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('[data-pl]', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target).join(' | ')}`)), [], `axe ${n}`); };
/** Припокриване на различни температури и повече от една ръчна задача наведнъж – по записа */
const check = (s, ovens = 1) => {
  const span = (x) => [s.starts[x.id], s.starts[x.id] + x.minutes], over = (a, b) => span(a)[0] < span(b)[1] && span(b)[0] < span(a)[1];
  const open = s.tasks.filter((x) => !(x.id in s.done)), oven = open.filter((x) => x.kind === 'oven' || x.kind === 'preheat'), hands = open.filter((x) => x.kind === 'active' || x.kind === 'stove');
  if (ovens === 1) for (const a of oven) for (const b of oven) if (a !== b && a.temp !== b.temp) ok(!over(a, b), `${a.id} ${b.id} в една фурна`);
  for (const a of hands) for (const b of hands) if (a !== b) ok(!over(a, b), `${a.id} ${b.id} един човек`);
  for (const x of s.tasks) for (const p of x.after) { const y = s.tasks.find((z) => z.id === p); if (!(p in s.done)) ok(span(y)[1] <= span(x)[0], `${p} преди ${x.id}`); }
};
const end = (s) => Math.max(...s.tasks.map((x) => s.done[x.id] ?? s.starts[x.id] + x.minutes));

await at('2026-12-28T08:00:00+02:00');
await t.step('празен график: noindex, без ястия; от рецептата ястието влиза в графика', async () => {
  await t.go(URL_BG); eq(await loc('meta[name="robots"]').getAttribute('content'), 'noindex, nofollow'); ok(await loc('[data-pl-nodishes]').isVisible()); ok(!(await loc('[data-pl-planbox]').isVisible()));
  await t.go(`/bg/recepti/${MAIN}/`); await loc(`a[href="${URL_BG}#dish=${MAIN}"]`).click(); await loc(`[data-pl-dish="${MAIN}"] a`).waitFor(); eq(new URL(P().url()).hash, '');
});
await t.step('още две ястия от търсенето само с клавиатура', async () => {
  for (const id of [SALAD, SWEET]) {
    const name = await P().evaluate(async (i) => (await (await fetch(`/plan/${i}.json`)).json()).titles.bg, id);
    await loc('[data-pl-q]').focus(); await P().keyboard.type(name.split(' ').slice(0, 3).join(' ')); const b = loc(`[data-pl-f="pick:${id}"]`); await b.waitFor(); await b.focus(); await P().keyboard.press('Enter'); await loc(`[data-pl-dish="${id}"]`).waitFor();
  }
  eq((await state()).dishes.map((d) => d.id), [MAIN, SALAD, SWEET]);
});
await t.step('за 19:00 с една фурна: график по часове, без застъпени температури и двойна ръчна работа; оценките са обозначени', async () => {
  await kitchen('serve', SERVE); await loc('[data-pl-make]').click(); await loc('[data-pl-row]').first().waitFor();
  const s = await state(); eq(s.serve, await minute(SERVE)); eq(end(s), s.serve); check(s);
  ok(/Всичко е готово в 19:00/.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]')); eq(await loc('[data-pl-row]').count(), s.tasks.length); ok((await txt('[data-pl-timeline]')).includes('оценка – проверете')); ok(s.tasks.some((x) => x.kind === 'preheat'));
});
await t.step('T05: конфликт за фурната – показан и решен; с две фурни го няма', async () => {
  const one = await state(); ok(/Подредено заради кухнята[\s\S]*фурна/.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]'));
  await kitchen('ovens', 2); await loc('[data-pl-row]').first().waitFor(); const two = await state(); eq(two.res.ovens, 2); eq(end(two), two.serve); check(two, 2); ok(!/защото фурна/.test(await txt('[data-pl-notes]')));
  ok(Math.min(...Object.values(two.starts)) >= Math.min(...Object.values(one.starts))); await kitchen('ovens', 1); check(await state());
});
await t.step('„Започвам“, таймер, „Закъснявам с 10 минути“: мести се само оставащото', async () => {
  const s = await state(), first = [...s.tasks].sort((a, b) => s.starts[a.id] - s.starts[b.id])[0];
  await at(new Date(s.starts[first.id] * 60000).toISOString()); await loc(`[data-pl-f="start:${first.id}"]`).click(); ok(/остават/.test(await txt(`[data-pl-state="${first.id}"]`)), `таймер: ${first.id} ${await txt(`[data-pl-row="${first.id}"]`)}`);
  const a = await state(); await loc('[data-pl-late]').click(); const b = await state();
  eq(b.starts[first.id], a.starts[first.id]); for (const x of b.tasks) if (x.id !== first.id) ok(b.starts[x.id] >= a.starts[x.id] + 10, x.id); eq(end(b), b.serve + 10); ok(/Готово в 19:10/.test(await txt("[data-pl-status]")), await txt("[data-pl-status]")); check(b);
  ok(/не може да е готово в 19:00[\s\S]*19:10/i.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]')); await loc('.pl-log summary').click(); ok(/Закъснение с 10 мин/.test(await txt('[data-pl-log]')), 'история');
  const m = b.tasks.find((x) => x.id === first.id).minutes; await at(new Date((b.started[first.id] + m) * 60000 + 1000).toISOString()); await loc('[data-pl-alert]', { hasText: 'Времето изтече' }).waitFor({ state: 'attached' }); ok(/изтече/.test(await txt(`[data-pl-state="${first.id}"]`)), `след срока: ${await txt(`[data-pl-state="${first.id}"]`)}`);
  await loc(`[data-pl-f="done:${first.id}"]`).click(); ok(first.id in (await state()).done, "done"); eq(await P().evaluate(() => document.activeElement?.getAttribute('data-pl-f')), `undo:${first.id}`);
});
await t.step('рестарт на браузъра: графикът, приключеното и започнатото са същите', async () => {
  const s = await state(), next = [...s.tasks].filter((x) => !(x.id in s.done)).sort((a, b) => s.starts[a.id] - s.starts[b.id])[0];
  await loc(`[data-pl-f="start:${next.id}"]`).click(); const before = await state();
  await t.reopen(); await at(new Date((before.started[next.id] + 1) * 60000).toISOString()); await t.go(URL_BG); await loc('[data-pl-row]').first().waitFor(); const after = await state(); eq(after, before);
  eq(await loc('[data-pl-row].is-done').count(), 1); eq(await loc('[data-pl-row].is-run').count(), 1); ok(/остават/.test(await txt(`[data-pl-state="${next.id}"]`))); ok((await txt(`[data-pl-row="${next.id}"]`)).includes(':'));
});
await t.step('промяна след започване: приключеното остава, оставащото се подрежда; преместване с бутон показва конфликта', async () => {
  const a = await state(), done = Object.keys(a.done)[0], run = Object.keys(a.started).find((i) => !(i in a.done)), open = a.tasks.find((x) => !(x.id in a.done) && !(x.id in a.started) && x.after.length);
  await openGroups(); await loc(`[data-pl-task="${open.id}"] [data-pl-min]`).fill('33'); await loc(`[data-pl-task="${open.id}"] [data-pl-min]`).dispatchEvent('change');
  const b = await state(); eq(b.done[done], a.done[done]); eq(b.started[run], a.started[run]); eq(b.tasks.find((x) => x.id === open.id).src, 'user'); ok((await txt(`[data-pl-task="${open.id}"]`)).includes('ваша настройка')); for (const x of b.tasks) if (!(x.id in b.done) && !(x.id in b.started)) ok(b.starts[x.id] >= Math.floor(Date.parse(await P().evaluate(() => new Date().toISOString())) / 60000), x.id);
  await loc(`[data-pl-f="earlier:${open.id}"]`).click(); eq((await state()).starts[open.id], b.starts[open.id] - 5); ok(/Конфликти в графика/.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]'));
  await loc('[data-pl-remake]').click(); const c = await state(); eq(c.done[done], a.done[done]); ok(!/Конфликти/.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]'));
});
await t.step('циклична зависимост се назовава; поправя се', async () => {
  const clear = loc('[data-pl-clear]'); await clear.click(); await clear.click(); eq(await state(), null); await at('2026-12-28T08:00:00+02:00');
  await t.go(`${URL_BG}#dish=${MAIN}`); await loc(`[data-pl-dish="${MAIN}"]`).waitFor(); await kitchen('serve', SERVE); await loc('[data-pl-make]').click(); await openGroups();
  const s = await state(), a = s.tasks[0].id, z = s.tasks.at(-1).id; await loc(`[data-pl-task="${a}"] [data-pl-after]`).selectOption(z); await loc('[data-pl-notes]', { hasText: 'чакат взаимно' }).waitFor(); eq(await loc('[data-pl-row]').count(), 0);
  await openGroups(); await loc(`[data-pl-task="${a}"] [data-pl-after]`).selectOption(''); await loc('[data-pl-make]').click(); eq(await loc('[data-pl-row]').count(), s.tasks.length);
});
await t.step('невъзможен час: най-ранният постижим и причината; 0 фурни', async () => {
  await kitchen('serve', '2026-12-28T09:00'); const s = await state(); ok(end(s) > s.serve); ok(/Не може да е готово в 09:00[\s\S]*най-ранният[\s\S]*Само стъпките на/i.test(await txt('[data-pl-notes]')), await txt('[data-pl-notes]')); ok(Math.min(...Object.values(s.starts)) >= await minute('2026-12-28T08:00'));
  await kitchen('ovens', 0); ok(/фурна/.test(await txt('[data-pl-notes]'))); eq(await loc('[data-pl-row]').count(), 0); await kitchen('ovens', 1); await loc('[data-pl-make]').click(); ok(await loc('[data-pl-row]').count() > 0);
});
await t.step('дълго изчакване: начало предния ден', async () => {
  await kitchen('serve', '2026-12-30T07:00'); await openGroups(); const s = await state(), id = s.tasks[0].id;
  await loc(`[data-pl-task="${id}"] [data-pl-kind]`).selectOption('marinate'); await openGroups(); await loc(`[data-pl-task="${id}"] [data-pl-min]`).fill('720'); await loc(`[data-pl-task="${id}"] [data-pl-min]`).dispatchEvent('change');
  ok((await txt('[data-pl-timeline] h3')).includes('предния ден')); const a = await state(); eq(end(a), a.serve); eq(a.tasks[0].minutes, 720); ok(a.starts[id] < await minute('2026-12-30T00:00'));
});
await t.step('списък за пазаруване: без дубликати при повторно изпращане и спрямо седмичното меню', async () => {
  await P().evaluate(() => { localStorage.removeItem('cooking-plan'); localStorage.removeItem('shopping-list'); }); await at('2026-12-28T08:00:00+02:00');
  await t.go(`${URL_BG}#dish=${MAIN}`); await loc(`[data-pl-dish="${MAIN}"]`).waitFor(); await t.go(`${URL_BG}#dish=${SWEET}`); await loc(`[data-pl-dish="${SWEET}"]`).waitFor(); await kitchen('serve', SERVE);
  await loc('[data-pl-shop]').click(); await loc('[data-pl-shopout]', { hasText: 'в списъка' }).waitFor(); const one = await list(); eq(one, [`plan:2026-12-29:${MAIN}`, `plan:2026-12-29:${SWEET}`]); await loc('[data-pl-shop]').click(); await P().waitForTimeout(500); eq(await list(), one);
  // менюто праща същото ястие за същия ден: партидата от графика се заменя
  await P().evaluate((r) => localStorage.setItem('week-menu', JSON.stringify({ v: 1, start: 1, extra: 0, people: { breakfast: 2, lunch: 2, dinner: 2, extra: 2 }, sent: {}, slots: { '2026-12-29.dinner': { r, n: 4 } } })), MAIN);
  await t.go('/bg/sedmichno-menyu/'); await loc('.mn-title a').first().waitFor(); await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor(); eq(await list(), [`menu:2026-W53:2026-12-29.dinner`, `plan:2026-12-29:${SWEET}`]);
  await t.go(URL_BG); await loc('[data-pl-shop]').click(); await loc('[data-pl-shopout]', { hasText: 'седмичното меню' }).waitFor(); eq(await list(), [`menu:2026-W53:2026-12-29.dinner`, `plan:2026-12-29:${SWEET}`]);
});
await t.step('ястията от ден в менюто: от връзката в менюто и от избора на ден; порциите идват от менюто', async () => {
  await P().evaluate(([a, b]) => { localStorage.removeItem('cooking-plan'); localStorage.setItem('week-menu', JSON.stringify({ v: 1, start: 1, extra: 0, people: { breakfast: 2, lunch: 2, dinner: 2, extra: 2 }, sent: {}, slots: { '2026-12-30.lunch': { r: a, n: 3 }, '2026-12-30.dinner': { r: b, n: 5 } } })); }, [SALAD, MAIN]);
  await t.go('/bg/sedmichno-menyu/'); await loc('.mn-plan').first().click(); await loc(`[data-pl-dish="${MAIN}"]`).waitFor(); await loc(`[data-pl-dish="${SALAD}"]`).waitFor(); let s = await state(); eq(s.dishes.map((d) => [d.id, d.portions, d.date]), [[SALAD, 3, '2026-12-30'], [MAIN, 5, '2026-12-30']]); eq(s.serve, await minute('2026-12-30T19:00'));
  await loc(`[data-pl-f="rm:${SALAD}"]`).click(); await loc(`[data-pl-f="rm:${MAIN}"]`).click(); await loc('[data-pl-day]').selectOption('2026-12-30'); await loc('[data-pl-addday]').click(); await loc(`[data-pl-dish="${MAIN}"]`).waitFor(); s = await state(); eq(s.dishes.length, 2);
});
await t.step('цикъл след започване не губи приключеното; цялата стъпка се отваря', async () => {
  await loc('[data-pl-make]').click(); const s = await state(), a = s.tasks[0].id, z = s.tasks.filter((x) => x.dish === s.tasks[0].dish).at(-1).id; await loc(`[data-pl-f="done:${a}"]`).click();
  await loc(`[data-pl-row="${a}"] [data-pl-full] summary`).click(); ok((await txt(`[data-pl-row="${a}"] [data-pl-full] p`)).length > 20);
  await openGroups(); await loc(`[data-pl-task="${a}"] [data-pl-after]`).selectOption(z); await loc('[data-pl-notes]', { hasText: 'чакат взаимно' }).waitFor(); ok(a in (await state()).done); await P().reload(); await loc('[data-pl-row]').first().waitFor(); ok(a in (await state()).done);
  await openGroups(); await loc(`[data-pl-task="${a}"] [data-pl-after]`).selectOption(''); ok(a in (await state()).done);
});
await t.step('два раздела виждат един график', async () => {
  const other = await t.context.newPage(); await other.clock.setFixedTime(new Date('2026-12-28T08:00:00+02:00')); await other.goto(BASE + URL_BG); await other.locator('[data-pl-dish]').first().waitFor();
  await loc(`[data-pl-f="rm:${SALAD}"]`).click(); await other.locator(`[data-pl-dish="${SALAD}"]`).waitFor({ state: 'detached' }); await other.close();
});
await t.step('повреден запис: предупреждава и работи', async () => {
  await P().evaluate(() => localStorage.setItem('cooking-plan', '{счупено')); await P().reload(); ok(await loc('[data-pl-warn]').isVisible()); await t.go(`${URL_BG}#dish=${MAIN}`); await loc(`[data-pl-dish="${MAIN}"]`).waitFor();
});
await t.step('английски', async () => {
  await t.go('/en/cooking-plan/'); await loc(`[data-pl-dish="${MAIN}"] a`, { hasText: /[a-z]/i }).waitFor(); await loc('[data-pl-make]').click(); await loc('[data-pl-row]').first().waitFor(); await openGroups(); ok(!/[а-я]/i.test(await txt('[data-pl]')), (await txt('[data-pl]')).match(/.{0,40}[а-я].{0,40}/i)?.[0]);
});
const three = async () => { await P().evaluate(() => localStorage.removeItem('cooking-plan')); for (const id of [SALAD, MAIN, SWEET]) { await t.go(`${URL_BG}#dish=${id}`); await loc(`[data-pl-dish="${id}"] a`).waitFor(); } await kitchen('serve', SERVE); await loc('[data-pl-make]').click(); await loc('[data-pl-row]').first().waitFor(); };
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) await t.step(`${w} px: без хоризонтално превъртане, цели поне 44 px`, async () => {
  await P().setViewportSize({ width: w, height: h }); await three(); await openGroups(); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'преливане');
  eq(await loc('[data-pl] button:visible, [data-pl] summary:visible, [data-pl] select:visible, [data-pl] input:visible').evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.outerHTML.slice(0, 80))), []);
});
await t.step('тъмна и светла тема, axe; снимки', async () => {
  await P().emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await P().setViewportSize({ width: 390, height: 844 }); await three(); await openGroups(); await axe('тъмна'); await loc('[data-pl-timeline]').scrollIntoViewIfNeeded(); await t.shot('f15-telefon');
  await P().emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' }); await P().setViewportSize({ width: 1280, height: 900 }); await t.go(URL_BG); await loc('[data-pl-row]').first().waitFor(); await axe('светла'); await t.shot('f15-kompyutar', { fullPage: true });
});
await t.step('без localStorage графикът работи и казва, че не се записва', async () => {
  await t.context.addInitScript(() => { for (const f of ['getItem', 'setItem']) Storage.prototype[f] = () => { throw new DOMException('no', 'SecurityError'); }; }); const n = t.errors.length;
  await t.go('/bg/'); await t.go(`${URL_BG}#dish=${MAIN}`); await loc(`[data-pl-dish="${MAIN}"]`).waitFor(); ok(/не позволява запис/.test(await txt('[data-pl-status]'))); await loc('[data-pl-make]').click(); ok(await loc('[data-pl-row]').count() > 0); t.errors.splice(n);
});
await t.end();
