// Сценарий T06, само с клавиатура (нито едно щракване): област от картата на България → кухня от картата на света → бройките
// срещу реалните списъци → случайна рецепта от кухнята → запис в дневника; axe на всяка страница. Потвърдените връзки са тестови.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { BASE, eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('t06-maps'), P = () => t.page, BGMAP = '/bg/karta-na-balgariya/', WORLD = '/bg/karta-na-sveta/';
// цветовете се мерят след края на появяването (иначе axe хваща полупрозрачен текст)
const settled = () => P().waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().iterations === Infinity));
const axe = async (name) => { await settled(); await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => `${n.target} ${JSON.stringify(n.any?.[0]?.data ?? '')}`).join(' | ')}`)), [], name); };
// мишката и докосването са забранени за целия сценарий: всяко натискане с показалец е грешка
await t.context.addInitScript(() => addEventListener('pointerdown', () => sessionStorage.setItem('t06-pointer', '1'), true));
/** Tab, докато фокусът стигне до целта; връща броя натискания. Фокусът трябва да се вижда. */
const tabTo = async (sel, max = 260) => {
  for (let i = 1; i <= max; i++) {
    await P().keyboard.press('Tab');
    if (await P().evaluate((s) => !!document.activeElement?.matches(s), sel)) {
      // при плавно превъртане фокусираният елемент идва в екрана след миг; рамката може да е върху фигурата в самата връзка
      const see = () => P().evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), css = [e, ...e.querySelectorAll('*')].map((x) => getComputedStyle(x)); return { on: r.bottom > 0 && r.top < innerHeight, mark: css.some((c) => c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0), shape: css.map((c) => `${c.stroke}/${c.strokeWidth}`).join() }; });
      let seen; for (let k = 0; k < 20; k++) { seen = await see(); if (seen.on) break; await P().waitForTimeout(100); }
      if (!seen.mark) { const was = seen.shape; seen.mark = was !== (await P().evaluate(() => { const e = document.activeElement; e.blur(); const v = [e, ...e.querySelectorAll('*')].map((x) => getComputedStyle(x)).map((c) => `${c.stroke}/${c.strokeWidth}`).join(); e.focus({ focusVisible: true }); return v; })); }
      ok(seen.on && seen.mark, `${sel}: фокусът не се вижда ${JSON.stringify(seen)}`); return i;
    }
  }
  throw new Error(`Tab не стига до ${sel}`);
};
const enter = (url) => Promise.all([P().waitForURL(url), P().keyboard.press('Enter')]);
const recipes = (sel) => P().locator(sel).evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')).filter((h) => h.includes('/recepti/')))].sort());
let picked;

await t.step('картата на България: с Tab и Enter се отваря област; показаните рецепти съществуват и са от тази област', async () => {
  const fx = await (await P().request.get(`${BASE}/f12-fixture.json`)).json();
  await t.go(BGMAP); await tabTo('[data-bgm="rhodopes"]'); await axe('карта на България'); await enter(/rhodopes/);
  const list = await recipes('[data-bgm-kind] a'); eq(list, [fx.traditional, fx.multi].map((s) => `/bg/recepti/${s}/`).sort());
  for (const u of list) eq((await P().request.get(BASE + u)).status(), 200, u);
  await axe('област');
});
await t.step('картата на света: кухня с клавиатура; броят съвпада с нейния списък и със страницата на кухнята', async () => {
  await t.go(WORLD); await tabTo('[data-wm-item="french"] [data-wm-pick]'); await P().keyboard.press('Enter');
  await P().waitForFunction(() => location.search === '?cuisine=french');
  const n = Number((await P().locator('[data-wm-item="french"] [data-wm-count]').textContent()).match(/\d+/)[0]), list = await recipes('[data-wm-item="french"] details a');
  eq(list.length, n, 'списъкът под картата'); picked = list; await axe('карта на света');
  // независимо от страницата: търсенето с филтри намира същите рецепти по своя индекс
  await tabTo('[data-wm-item="french"] [data-wm-all]'); await enter(/kategorii\/\?cuisine=french/);
  const found = async () => (await P().locator('#rezultati a:visible').evaluateAll((l) => [...new Set(l.map((a) => new URL(a.href).pathname).filter((h) => /^\/bg\/recepti\/[a-z0-9-]+\/$/.test(h)))].sort()));
  let own = []; for (let k = 0; k < 30 && own.length !== n; k++) { await P().waitForTimeout(150); own = await found(); }
  eq(own, list, 'същите рецепти във филтъра');
});
await t.step('случайна рецепта от кухнята се отваря с клавиатура и се записва в дневника', async () => {
  const u = picked[Math.floor(Math.random() * picked.length)]; console.log(`  случайна: ${u}`);
  await t.go(`${WORLD}?cuisine=french`); await tabTo('[data-wm-item="french"] details summary'); await P().keyboard.press('Enter'); await tabTo(`[data-wm-item="french"] details a[href="${u}"]`); await enter(new RegExp(u));
  await axe('рецепта'); await tabTo('[data-cooked-toggle]', 400); await P().keyboard.press('Enter');
  await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status]').textContent));
  const title = (await P().locator('h1').textContent()).trim();
  await tabTo('[data-actions-status] a'); await enter(/dnevnik/); await P().locator('[data-diary-entry]').first().waitFor();
  eq(await P().locator('[data-diary-entry]').count(), 1); ok((await P().locator('[data-diary-entry]').textContent()).includes(title), 'името на рецептата е в дневника'); await axe('дневник');
  await t.shot('dnevnik');
});
await t.step('нищо не е натиснато с мишка или докосване', async () => eq(await P().evaluate(() => sessionStorage.getItem('t06-pointer')), null));
await t.end();
