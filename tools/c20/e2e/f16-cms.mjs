// F16 в редактора: проба, повторна проба след промяна, потвърждение, оттегляне, бележка за снимка, списъкът „Кулинарни проби“, достъпност. Пуска се с tools/c20/f16-cms.sh.
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { BASE, eq, ok, start } from './lib.mjs';
const axe = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8'), ED = '/admin/recipes/edna-supa/edit';
const t = await start('f16-cms', { bypassCSP: true }); const P = () => t.page, L = (s) => P().locator(s), state = (s) => L(`#proba [data-state="${s}"]`).waitFor(), txt = async (s) => (await L(s).first().textContent()).replace(/\s+/g, ' ').trim();
await t.step('вход и раздел „Проба в кухня“: празно по подразбиране', async () => {
  await t.go('/admin/login'); await L('[name=email]').fill('owner@example.invalid'); await L('[name=password]').fill('Силна-парола-2026!'); await L('form button[type=submit]').click(); await P().waitForURL((u) => !u.pathname.endsWith('/login'));
  await t.go(ED); await state('none'); ok(/Още няма записана проба/.test(await txt('#proba [data-state]'))); ok(/магданоз/.test(await txt('[data-in-tips]')), 'разликата от съветите се вижда');
});
const save = async (basis) => { const f = L('[data-trial-form]'); await f.locator('[name=on]').fill('2026-02-03'); await f.locator('[name=result]').selectOption('ok'); await f.locator('[name=basis]').fill(basis); await f.locator('[name=cookedBy]').fill('ТЕСТ-ГОТВАЧ'); await f.locator('button[type=submit]').click(); };
await t.step('нова проба се записва и остава след презареждане', async () => { await save('ТЕСТ: сварена по текста, измерено време 10 минути.'); await state('current'); eq(await L('[data-trial]').count(), 1); await P().reload(); await state('current'); ok(/3 февруари 2026/.test(await txt('[data-trial]'))); ok(/ТЕСТ-ГОТВАЧ/.test(await txt('[data-trial]'))); });
await t.step('промяна в количеството и запис на рецептата → „нужна е повторна проба“ веднага и в списъка', async () => {
  const a = L('input').filter({ hasNot: P().locator('x') }); let done = false;
  for (let i = 0; i < await a.count() && !done; i++) if ((await a.nth(i).inputValue().catch(() => '')) === '4' && await a.nth(i).isVisible() && !(await a.nth(i).evaluate((e) => !!e.closest('#proba')))) { await a.nth(i).fill('6'); await a.nth(i).blur(); done = true; }
  ok(done, 'полето за порции'); await P().getByRole('button', { name: /^Запази/ }).first().click(); await state('stale'); ok(/порци/.test(await txt('#proba [data-state]')), await txt('#proba [data-state]')); await t.shot('stale');
  await t.go('/admin/trials'); ok(/edna-supa|Една супа|supa/i.test(await txt('main')), 'в списъка');
});
await t.step('„Промяната не засяга готвенето“ иска обяснение и връща пробата; оттегляне', async () => {
  await t.go(ED); await state('stale'); await L('[data-keep]').click(); await L('dialog[open] input, dialog[open] textarea').first().fill('ТЕСТ: само по-ясно изписване, без промяна в готвенето.'); await L('dialog[open] button').filter({ hasText: /Потвърди|Запиши|Важи|Да/ }).first().click(); await state('edited');
  await L('[data-revoke]').click(); await L('dialog[open] input, dialog[open] textarea').first().fill('ТЕСТ: грешен запис'); await L('dialog[open] button').filter({ hasText: 'Оттегли' }).first().click(); await state('none'); ok(/Оттеглена/.test(await txt('[data-trial]')));
});
await t.step('бележка „кадърът показва друго“: двата езика, премахване', async () => {
  const f = L('[data-note-form]'); await f.locator('select').selectOption({ index: 1 }); await f.locator('textarea').nth(0).fill('На кадъра има ТЕСТ гарнитура.'); await f.locator('textarea').nth(1).fill('The photo shows a TEST garnish.'); await f.locator('button[type=submit]').click(); await L('[data-photo-notes] li').waitFor(); ok(/TEST garnish/.test(await txt('[data-photo-notes]')));
  await L('[data-note-remove]').click(); await L('[data-photo-notes]').waitFor({ state: 'detached' });
});
await t.step('320 и 1280 px: нищо не излиза встрани; axe без сериозни нарушения', async () => {
  for (const w of [320, 1280]) { await P().setViewportSize({ width: w, height: 850 }); await t.go(ED); await state('none'); eq(await L('#proba').evaluate((e) => e.scrollWidth - e.clientWidth), 0, `${w}`); await P().evaluate(axe); eq(await P().evaluate(async () => (await axe.run('#proba', { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 140)}`)), [], `${w}`); }
});
await t.end();
