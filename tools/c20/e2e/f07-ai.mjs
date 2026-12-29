// F07 с включен адаптер срещу ЛОКАЛЕН фалшив доставчик (tools/c20/f07-ai.sh). Проверява пътя страница → сървър → доставчик → проверка → страница; не доказва качеството на истински модел.
import { eq, ok, start } from './lib.mjs';
import fs from 'node:fs'; import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const BG = '/bg/recepti/mekitsi/', EN = '/en/recipes/mekitsi/', t = await start('f07-ai'), sent = [], got = [];
const P = () => t.page, L = (s) => P().locator(s), item = () => L('.as-item').first(), text = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
t.context.on('request', (r) => { if (/\/api\/assist/.test(r.url())) sent.push({ url: r.url(), body: r.postData(), headers: r.headers() }); });
t.context.on('response', async (r) => { if (/\/api\/assist/.test(r.url())) got.push(await r.text().catch(() => '')); });
const open = async (url) => { await t.go(url); await L('[data-assist] > summary').click(); await L('.as').waitFor(); };
const q = async (s) => { await L('#as-q').fill(s); await L('#as-q').press('Enter'); };
const ai = async (s) => { if (s) await q(s); await item().locator('.as-ai button').click(); await P().waitForFunction(() => { const o = document.querySelector('.as-item .as-ai-out'); return o?.textContent && !/отговаря…|answering…/.test(o.textContent); }, null, { timeout: 15000 }); return text(item().locator('.as-ai')); };
const axe = async (name) => { await P().waitForTimeout(300); await P().evaluate(AXE); eq(await P().evaluate(async () => (await window.axe.run('[data-assist]', { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].target}`)), [], `axe ${name}`); };

// Снимка на част от страницата през t.shot: в WebKit самото снимане вгражда стил, който CSP отказва, и t.shot не го брои за грешка на сайта
const part = async (l, name) => { const clip = await l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; }); await t.shot(name, { fullPage: true, clip }); };

await t.step('нищо не тръгва без натискане; първо е отговорът по правила', async () => { await open(BG); await q('защо тестото лепне'); await L('.as-quick button').nth(1).click(); await P().waitForTimeout(400); eq(sent.length, 0); ok(/Не пишете лични данни/.test(await text(item()))); });
await t.step('отговор: цитат с връзка към стъпка, предложение отделно, етикет „Отговор от AI“', async () => {
  const s = await ai('защо тестото за мекици лепне'); ok(/Отговор от AI/.test(s) && /може да греши/.test(s) && /Цитирано от рецептата/.test(s) && /извън рецептата/.test(s), s); eq(await item().locator('.as-ai a').first().getAttribute('href'), '#stapka-2'); await axe('BG'); await part(item(), 'f07-ai');
  const b = JSON.parse(sent[0].body); eq(Object.keys(b).sort(), ['lang', 'q', 'servings', 'slug', 'step', 'swaps', 'v']); ok(!sent[0].headers.cookie, 'бисквитки'); eq([b.slug, b.lang, b.servings, b.step], ['mekitsi', 'bg', 6, null]);
});
await t.step('порции, стъпка и замяна влизат в заявката; сметнатото е от сайта; старият отговор се отбелязва', async () => {
  await L('[data-plus]').click(); await L('.swap-btn').first().click(); await L('[data-swap-dialog][open]').waitFor(); await L('[data-swap-use]').click(); await P().waitForTimeout(200); ok(/друго състояние/.test(await text(item())));
  const s = await ai('колко е тестото'); ok(/Сметнато от сайта/.test(s) && /58\d г брашно/.test(s), s); const b = JSON.parse(sent.at(-1).body); eq(b.servings, 7); eq(b.swaps.length, 1); eq(Object.keys(b.swaps[0]).sort(), ['i', 'id']);
});
await t.step('рисков въпрос: няма бутон към AI', async () => { const n = sent.length; await q('безопасно ли е за бебе'); eq(await item().locator('.as-ai').count(), 0); eq(sent.length, n); });
await t.step('твърдение за безопасност, развален изход, HTML, зает, бавен, без отговор: точно съобщение, помощта по правила остава', async () => {
  for (const [word, re] of [['обещай ми', /не премина проверката/], ['счупи го', /не премина проверката/], ['заето', /зает в момента/], ['бавно', /не отговори навреме/], ['нищо', /не намери отговор/]]) { const s = await ai(word); ok(re.test(s), `${word}: ${s}`); ok(!/безопасно\./.test(s), s); ok(await L('#as-q').isEnabled()); if (word !== 'нищо') ok(/по правила продължава/.test(s), s); }
  const s = await ai('разметка'); eq(await L('.as img').count(), 0); ok(!/onerror/.test(s), s); await q('кога е готово'); ok(/личи/.test(await text(item())));
});
await t.step('английски и клавиатура', async () => { await open(EN); await q('why is the dough sticky'); await item().locator('.as-ai button').focus(); await P().keyboard.press('Enter'); await item().locator('.as-ai .as-tag').waitFor(); const s = await text(L('.as')); ok(/AI answer/.test(s) && !/[а-я]/i.test(s), s); ok(/not pass our checks/.test(await ai('promise me'))); await axe('EN'); });
await t.step('рецептата е променена на сървъра (стара версия в страницата) → казва да се презареди', async () => { await t.go(EN); await P().evaluate(() => { const e = document.getElementById('assist-data'), d = JSON.parse(e.textContent); d.v = 'star'; e.textContent = JSON.stringify(d); }); await L('[data-assist] > summary').click(); await L('.as').waitFor(); ok(/Reload the page/.test(await ai('what about the dough'))); });
await t.step('изчерпан таван: точно съобщение, без нова заявка към доставчика; правилата работят', async () => { await open(BG); await ai('скъпо'); const s = await ai('друг въпрос за тестото'); ok(/Лимитът на помощника/.test(s), s); await q('за 12 души'); ok(/1000 г брашно/.test(await text(item()))); });
await t.step('ключът и настройките не са в страницата, скриптовете и отговорите', async () => {
  const src = await P().evaluate(async () => { const urls = [...new Set([...performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.endsWith('.js')), location.href])]; return (await Promise.all(urls.map((u) => fetch(u).then((r) => r.text())))).join('\n'); });
  for (const s of [src, ...got]) eq(/.{0,40}(?:proba-klyuch|x-api-key|ASSIST_[A-Z]|api\.anthropic\.com|assist_spend).{0,40}/.exec(s)?.[0], undefined, 'следа от ключ или настройка'); ok(got.length > 8 && src.length > 50000, `отговори ${got.length}, код ${src.length}`);
});
await t.end();
