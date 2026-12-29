// T09: изключени AI, eBag, микрофон, цени и синхронизация (и без сървър за профили). Основният сайт работи, ограниченията са казани точно,
// нищо не изглежда успешно, без да е станало. /api/* отговаря 502 без тяло – както когато администрацията е спряна.
import { BASE, eq, ok, start } from './lib.mjs';
const R = 'kozunak', REC = `/bg/recepti/${R}/`, EN = `/en/recipes/${R}/`;
const t = await start('t09-off');
await t.context.addInitScript(() => {
  for (const n of ['SpeechRecognition', 'webkitSpeechRecognition', 'speechSynthesis', 'SpeechSynthesisUtterance']) Object.defineProperty(window, n, { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
});
await t.context.route('**/api/**', (r) => r.fulfill({ status: 502, body: '' }));
const P = () => t.page, L = (s) => P().locator(s), flat = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim(), txt = async (s) => flat(await L(s).first().textContent());
const sent = []; t.context.on('request', (r) => sent.push({ m: r.method(), u: new URL(r.url()) }));
const api = () => sent.filter((r) => r.u.pathname.startsWith('/api/')).map((r) => `${r.m} ${r.u.pathname}`);
const has = (s, re) => P().waitForFunction(([s, x]) => new RegExp(x).test(document.querySelector(s)?.textContent ?? ''), [s, re.source]).catch(async () => { throw new Error(`${s}: очаквано ${re}, има „${await txt(s).catch(() => 'нищо')}“`); });
const store = (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x) ?? 'null'), k);

await t.step('основното работи: начална, търсене с условия, рецепта, порции, списък, любими, дневник', async () => {
  eq((await t.go('/bg/')).status(), 200); ok(await L('main h1').first().isVisible(), 'заглавие на началната');
  await t.go(`/bg/tursene/?q=${encodeURIComponent('супа до 90 минути')}`); await P().waitForFunction(() => document.getElementById('search-results')?.dataset.ready !== undefined && !document.getElementById('search-results').hasAttribute('aria-busy')); const found = await L('.result').evaluateAll((l) => l.map((x) => new URL(x.dataset.url, location.href).pathname)); ok(found.length > 0, 'няма резултати');
  const K = await P().evaluate(async () => (await fetch('/bg/kitchen.json')).json()); ok(found.every((u) => K.recipes.find((r) => r.u === u).m <= 90), 'условието за време не се спазва');
  await t.go(REC); const n = Number(await txt('[data-servings]')); await L('[data-plus]').click(); eq(Number(await txt('[data-servings]')), n + 1);
  await L('[data-add-list]').click(); await P().waitForFunction(() => localStorage.getItem('shopping-list')); eq((await store('shopping-list'))[0].slug, R);
  await L('[data-cooked-toggle]').first().click(); await has('[data-actions-status]', /дневника/); eq((await store('cooking-diary')).entries.length, 1, 'записът наистина е в браузъра');
  await t.go('/bg/spisak/'); ok(await L('.shop-list .ing-text').count() > 3, 'продуктите са в списъка'); await t.go('/bg/dnevnik/'); await L('[data-diary-entry]').first().waitFor(); eq(await L('[data-diary-entry]').count(), 1);
});
await t.step('оценки и коментари без сървър: казано е, че ги няма; без „Бъдете първи“ и без действащи копчета', async () => {
  for (const [u, off, first] of [[REC, /не са налични в момента/, 'Бъдете първи'], [EN, /not available at the moment/, 'Be the first']]) {
    await t.go(u); await L('[data-community-error]').waitFor({ state: 'visible' }); ok(off.test(await txt('[data-community-error]')));
    ok(!(await L('[data-community]').innerText()).includes(first), `„${first}“ при неизвестни оценки`);
    eq(await L('[data-community] button:visible:enabled').count(), 0); ok(!/★ \d/.test(await L('[data-community]').innerText()), 'измислена оценка');
  }
});
await t.step('вход без сървър: грешка, не успех; профилът не се показва като отворен', async () => {
  await t.go('/bg/vhod/'); await L('main form [name=email]').fill('proba@example.test'); await L('main form [name=password]').fill('samo-za-proba-123'); await L('main form [type=submit]').first().click();
  await P().waitForFunction(() => [...document.querySelectorAll('main [role=alert], main [role=status]')].some((e) => !e.hidden && e.textContent.trim()));
  eq(new URL(P().url()).pathname, '/bg/vhod/'); ok(!/mstate/.test(await P().evaluate(() => document.cookie))); await t.go('/bg/profil/'); ok(/Не сте влезли/.test(await txt('main')));
});
await t.step('eBag: няма страница, връзка, копче или текст; няма заявка', async () => {
  for (const u of ['/bg/ebag-kolichka/', '/en/ebag-cart/']) eq((await P().request.get(BASE + u)).status(), 404, u);
  for (const u of [REC, EN, '/bg/spisak/', '/bg/kakvo-imam/', '/bg/sedmichno-menyu/', '/bg/profil/', '/bg/poveritelnost/', '/bg/biskvitki/']) { const r = await P().request.get(BASE + u); eq(r.status(), 200, u); ok(!/ebag/i.test((await r.text()).replace(/<script[\s\S]*?<\/script>/g, '')), `eBag в ${u}`); }
  await t.go('/bg/spisak/'); ok(!/ebag/i.test(await L('body').innerText())); eq(sent.filter((r) => /ebag/i.test(r.u.href) && r.u.pathname.startsWith('/api')).length, 0);
});
await t.step('AI: въпросът получава отговор по правила, нарочен така; в блока не пише AI, няма копче и заявка за външен помощник', async () => {
  for (const [u, q, tag] of [[REC, 'колко време се пече', /^(Помощ по правила|Търсене в рецептата)$/], [EN, 'how long does it bake', /^(Rule-based help|Recipe search)$/]]) {
    await t.go(u); await L('[data-assist] > summary').click(); await L('[data-assist-body] .as-form input').fill(q); await L('[data-assist-body] .as-form [type=submit]').click(); await L('.as-item').first().waitFor();
    ok(tag.test(await txt('.as-item .as-tag')), await txt('.as-item .as-tag')); ok(/Въпросите не се изпращат|questions are not sent/.test(await txt('.as-about'))); eq(await L('.as-ai').count(), 0);
    ok(!/(?<!\p{L})(AI|ИИ|изкуствен интелект|artificial intelligence|Anthropic|Claude)(?!\p{L})/u.test(await L('[data-assist]').innerText()), 'споменат AI в блока при изключен помощник');
  }
  await P().waitForTimeout(300); eq(sent.filter((r) => /assist\/v1|assist-ai/.test(r.u.pathname)).length, 0);
});
await t.step('микрофон и глас: точно съобщение за всяко; стъпките и таймерът работят с бутони', async () => {
  await t.go(REC); await L('.recipe-head [data-cook-open]').click(); await L('dialog.cook[open]').waitFor(); await L('.ck-voice').click(); await L('.cv-read').waitFor();
  await L('.cv-mic').click(); await has('.cv-msg', /не поддържа гласови команди/); ok(!(await L('.cv-state').isVisible()), 'свети „Слушам“'); ok(!(await L('.cv-ask').isVisible()));
  await L('.cv-read').click(); await has('.cv-msg', /не може да чете на глас/); ok(!(await L('.cv-hush').isVisible()));
  const step = async () => Number(/\d+/.exec(await txt('.ck-progress'))[0]), a = await step(); await L('.ck-next').click(); eq(await step(), a + 1);
  for (let i = 0; i < 12 && !(await L('.ck-page:not(.is-old) .ck-start').count()); i++) await L('.ck-next').click(); await L('.ck-page:not(.is-old) .ck-start').first().click();
  await P().waitForFunction((k) => Object.keys(JSON.parse(localStorage.getItem(k) ?? '{}').timers ?? {}).length > 0, `cook-session:guest:${R}`);
});
await t.step('без цени: няма сума, а кое липсва; бюджетът отказва и не попълва менюто', async () => {
  await t.go(REC); await L('[data-cost] > summary').click(); await L('[data-cost] .cost-row').first().waitFor(); ok(/Още няма въведени цени/.test(await txt('[data-cost-body]'))); eq(await L('[data-cost] [data-sum]').count(), 0); ok(!/\d,\d\d (€|лв)/.test(await txt('[data-cost-body]')));
  await t.go('/bg/sedmichno-menyu/'); await L('[data-mn-days] .mn-day').first().waitFor(); await L('[data-mn-gen] summary').click(); await L('[name="budget"]').fill('100'); await L('[data-mn-genform] button[type="submit"]').click();
  await has('[data-mn-genout]', /Бюджетът не може да се ползва: още нямате въведени цени/); eq(Object.keys((await store('week-menu'))?.slots ?? {}).length, 0);
});
await t.step('синхронизация: изключена, нищо лично не тръгва, никъде не пише „Синхронизирано“', async () => {
  for (const u of ['/bg/sedmichno-menyu/', '/bg/spisak/', '/bg/dnevnik/', '/bg/lyubimi/', '/bg/profil/']) { await t.go(u); await P().waitForTimeout(300); ok(!/Синхронизирано|Синхронизираме/.test(await L('main').innerText()), u); }
  eq(await store('profile-sync'), null); eq(api().filter((x) => x !== 'POST /api/account/login' && !x.startsWith('GET ')), [], 'записи към сървъра'); eq(sent.filter((r) => /sync-run|sync-diary/.test(r.u.pathname)).length, 0, 'кодът на синхронизацията се тегли');
});
await t.step('само собственият адрес; нищо към чужди услуги', async () => { eq([...new Set(sent.filter((r) => /^https?:$/.test(r.u.protocol) && r.u.origin !== new URL(BASE).origin).map((r) => r.u.origin))], []); });
await t.end();
