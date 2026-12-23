// V6 (§50–51): достъпност (axe-core, светла и тъмна тема) и мобилен/таблетен изглед на страниците от жизнения цикъл в администрацията.
// Само срещу ИЗОЛИРАНАТА среда. Проверява: axe нарушения, хоризонтално преливане, клавиатурно отваряне/затваряне на диалога за изтриване.
import fs from 'node:fs';
import axe from 'axe-core';
import { launch, newPage, login, expect, summary, BASE } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const SLUG = process.env.SLUG || 'qa-recipe-a';
// GROUP=1 – страниците от жизнения цикъл; GROUP=2 – всички останали страници на администрацията (отделна стъпка, за да вървят паралелно)
const GROUP = process.env.GROUP || '1';
const REST = [['категории', '/admin/categories'], ['кухни', '/admin/cuisines'], ['коментари', '/admin/comments?status=all'], ['оценки', '/admin/ratings'], ['медия', '/admin/media'], ['медийна библиотека', '/admin/media/library'], ['кошче за снимки', '/admin/media/trash'], ['преводи', '/admin/translations'], ['превод', `/admin/recipes/${SLUG}/translation`], ['фото-история', `/admin/recipes/${SLUG}/story`], ['качество', '/admin/seo'], ['справки', '/admin/reports'], ['дубликати', '/admin/duplicates'], ['внос', '/admin/import'], ['резервни копия', '/admin/backups'], ['журнал', '/admin/audit'], ['настройки', '/admin/settings'], ['настройки на сайта', '/admin/site-settings']];
const PAGES = GROUP === '2' ? REST : [['табло', '/admin'], ['защита на медията', '/admin/media-protection'], ['знак по снимка', `/admin/recipes/${SLUG}/watermark`], ['работен процес', '/admin/workflow'], ['потребители', '/admin/users'], ['рецепти', '/admin/recipes'], ['нова рецепта', '/admin/recipes/new'], ['редактор', `/admin/recipes/${SLUG}/edit`], ['кошче', '/admin/recipes/trash'], ['публикуване', '/admin/publish']];
const report = [];
const browser = await launch();

const jobs = [];
for (const [w, h, label] of [[1440, 900, 'десктоп'], [768, 1024, 'таблет'], [390, 844, 'телефон'], [360, 740, 'малък телефон']]) {
  for (const scheme of ['таблет', 'малък телефон'].includes(label) ? ['light'] : ['light', 'dark']) jobs.push(async () => {
    const { ctx, page } = await newPage(browser, { viewport: { width: w, height: h }, colorScheme: scheme });
    await login(page);
    for (const [name, url] of PAGES) {
      await page.goto(BASE + url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await page.evaluate(axe.source);
      const r = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
      const v = r.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, sample: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      report.push({ viewport: label, scheme, page: name, violations: v, overflowPx: over });
      expect(v.length === 0, `axe ${label}/${scheme} ${name}: ${v.map((x) => `${x.id}(${x.n}) ${x.sample[0]}`).join('; ') || '0 нарушения'}`);
      expect(over <= 1, `${label} ${name}: без хоризонтално преливане${over > 1 ? ` (${over}px)` : ''}`);
      if (scheme === 'light') await page.screenshot({ path: `${OUT}/a11y-${w}-${url.replace(/\W+/g, '_')}.png` }).catch(() => {});
    }
    if (scheme === 'light' && GROUP === '1') { // клавиатура: бутонът „Изтрий“ → диалог с фокус вътре → Escape затваря, нищо не се изтрива
      await page.goto(`${BASE}/admin/recipes?q=${SLUG}`, { waitUntil: 'networkidle' });
      const btn = page.locator(`.rc-actions[data-slug="${SLUG}"] [data-act="trash"]`).first();
      if (await btn.count()) {
        await btn.focus(); await page.keyboard.press('Enter');
        await page.locator('dialog[open]').waitFor({ timeout: 8000 });
        const inside = await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'));
        await page.keyboard.press('Escape'); await page.waitForTimeout(600);
        const closed = (await page.locator('dialog[open]').count()) === 0;
        const still = (await page.locator(`.rc-actions[data-slug="${SLUG}"]`).count()) > 0;
        expect(inside && closed && still, `${label}: диалогът за изтриване се управлява с клавиатура (фокус вътре: ${inside}, Escape затваря: ${closed}, нищо не е изтрито: ${still})`);
      } else expect(false, `${label}: бутонът „Изтрий“ не е намерен`);
    }
    await ctx.close();
  });
}
// три изгледа наведнъж: всеки е в свой контекст със своя сесия и само чете (диалогът за изтриване се затваря с Escape)
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await j(); }));
const failed = summary(`Достъпност и мобилен изглед ${GROUP}`);
fs.writeFileSync(`${OUT}/a11y-report-${GROUP}.json`, JSON.stringify(report, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
