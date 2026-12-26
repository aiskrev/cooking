// F16 при записани проби (тестови данни от tools/c20/f16-fixture.mjs): сготвена, уточнена, за повторна проба, повреден запис, бележка за снимка.
import { BASE, eq, ok, start } from './lib.mjs';
const t = await start('f16-states'), P = () => t.page;
const row = async (u, k = 'trial') => { await t.go(u); await P().locator('.about-more > summary').click(); const r = P().locator(`[data-about-row="${k}"]`); return { kind: await r.getAttribute('data-trial'), text: (await r.locator('dd').textContent()).trim() }; };
const check = async (slug, kind, bgRe, enRe) => { for (const [u, re] of [[`/bg/recepti/${slug}/`, bgRe], [`/en/recipes/${slug}/`, enRe]]) { const r = await row(u); eq(r.kind, kind, u); ok(re.test(r.text), `${u}: ${r.text}`); ok(!/\{|undefined|NaN|Invalid/.test(r.text), r.text); } };
await t.step('сготвена по сегашния текст', () => check('mekitsi', 'current', /3 февруари 2026.*по този текст, за 4 порции/, /3 February 2026 from this text, for 4 servings/));
await t.shot('current');
await t.step('уточнена след пробата; една порция е в единствено число', () => check('mish-mash', 'edited', /за 1 порция\. След това уточнихме текста/, /for 1 serving\. We have clarified/));
await t.step('съществена промяна след пробата: нужна е нова, с казано какво е променено', () => check('kozunak', 'stale', /променихме порциите и техниката или температурата\. Предстои нова проба/, /changed the number of servings and the technique or temperature\. A new test cook is due/));
await t.shot('stale');
await t.step('повреден запис = няма запис; рецептата без запис го казва', async () => { await check('tikvenik', 'none', /Още нямаме записана проба/, /no test cook on record/); await check('banitsa-sas-sirene', 'none', /Още нямаме/, /no test cook/); });
await t.step('бележка за снимка от администрацията: на двата езика, с името на кадъра; липсваща снимка не се показва', async () => {
  for (const [u, re, no] of [['/bg/recepti/mekitsi/', /Снимка „.+“: На кадъра има сладко/, /Не се показва/], ['/en/recipes/mekitsi/', /Photo “.+”: The photo shows jam/, /Not shown/]]) { await t.go(u); const x = await P().locator('[data-photo-diff]').innerText(); ok(re.test(x), x); ok(!no.test(x)); }
});
await t.step('вътрешните полета не стигат до сайта', async () => { for (const u of ['/bg/recepti/mekitsi/', '/en/recipes/mekitsi/', '/mobile/v1/manifest.json']) { const h = await (await P().request.get(BASE + u)).text(); ok(!/ТЕСТ-ВЪТРЕШНО|example\.invalid|_origin/.test(h), u); } });
await t.end();
