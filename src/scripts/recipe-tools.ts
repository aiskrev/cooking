// Инструменти към рецептата: порции, копиране на продуктите, списък за пазаруване.
import { tc, locale } from '../i18n/client';
import { ingredientLine, nice, type Ing } from '../i18n/ingredients';
import { confirmOn, paintCounts } from './confirm';
import { base, getChecks, getServings, recipeId, root, setServings } from './recipe-state';

type IngData = { titles: Record<string, string | undefined>; lines: Record<string, Ing[] | undefined> };
const ingData: IngData | null = (() => { try { return JSON.parse(document.getElementById('ing-data')?.textContent || 'null'); } catch { return null; } })();

if (root) {
  const ings = [...root.querySelectorAll<HTMLElement>('[data-ing]')];
  const out = root.querySelector<HTMLOutputElement>('[data-servings]');
  const reset = root.querySelector<HTMLElement>('[data-reset]');
  const status = root.querySelector<HTMLElement>('[data-tools-status]')!;
  const mine = ingData?.lines[locale] ?? [];

  // Кратко осветяване на променените количества (само цвят, 180 ms); без движение – веднага
  root.addEventListener('animationend', (e) => { if (e.animationName === 'flash') (e.target as HTMLElement).classList.remove('is-changed'); });

  const render = () => {
    const servings = getServings(), k = servings / base;
    const changed: HTMLElement[] = [];
    ings.forEach((li, idx) => {
      const ing = mine[idx];
      if (!ing || !ing.s) return;
      const text = li.querySelector<HTMLElement>('.ing-text')!, line = ingredientLine(locale, ing, k);
      if (text.textContent === line) return;
      text.textContent = line;
      changed.push(text);
    });
    if (out && out.textContent !== String(servings)) { out.textContent = String(servings); changed.push(out); }
    changed.forEach((el) => el.classList.remove('is-changed'));
    if (changed.length) { void root.offsetWidth; changed.forEach((el) => el.classList.add('is-changed')); }
    if (reset) reset.hidden = servings === base;
  };
  root.querySelector('[data-minus]')?.addEventListener('click', () => setServings(getServings() - 1));
  root.querySelector('[data-plus]')?.addEventListener('click', () => setServings(getServings() + 1));
  reset?.addEventListener('click', () => setServings(base));
  document.addEventListener('recipe:scaled', render);

  // Избрани (отметнатите) или всички съставки – по индекс, за да може същият избор да се запише и на двата езика
  const selected = () => {
    const checked = getChecks();
    return checked.length ? checked : ings.map((_, i) => i);
  };
  const lines = () => selected().map((i) => ings[i].querySelector('.ing-text')!.textContent!.trim());
  const say = (t: string) => { status.textContent = t; };
  root.querySelector('[data-copy]')?.addEventListener('click', async () => {
    const text = lines().map((l) => `• ${l}`).join('\n');
    try { await navigator.clipboard.writeText(text); say(tc('tools.copied')); }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); say(tc('tools.copied')); } catch { say(tc('tools.copyFail')); }
      ta.remove();
    }
  });
  root.querySelector<HTMLElement>('[data-add-list]')?.addEventListener('click', (e) => {
    try {
      const slug = recipeId, servings = getServings();
      const list = JSON.parse(localStorage.getItem('shopping-list') || '[]').filter((x: any) => x.slug !== slug);
      const idx = selected();
      const k = servings / base;
      // редовете се записват и на двата езика (ако рецептата има превод), за да се показват на избрания език
      const byLang: Record<string, string[]> = {};
      for (const l of ['bg', 'en'] as const) {
        const src = ingData?.lines[l];
        if (src) byLang[l] = idx.map((i) => (src[i] ? ingredientLine(l, src[i], k) : '')).filter(Boolean);
      }
      byLang[locale] = lines();
      const titles: Record<string, string> = {};
      for (const l of ['bg', 'en']) { const tt = ingData?.titles[l]; if (tt) titles[l] = tt; }
      titles[locale] = titles[locale] ?? (document.querySelector('h1')?.textContent ?? slug).trim();
      // съставките на български с количествата за избраните порции – за търсене в магазин
      const raw = ingData?.lines.bg && idx.filter((i) => ingData.lines.bg![i]).map((i) => ({ g: ingData.lines.bg![i], e: ingData.lines.en?.[i]?.n })).map(({ g, e }) => ({ n: g.n, ...(e ? { e } : {}), ...(g.a !== undefined ? { a: g.s && k !== 1 ? nice(g.a * k, g.u ?? '') : g.a } : {}), ...(g.u ? { u: g.u } : {}) }));
      list.push({ slug, servings, titles, items: byLang[locale], itemsByLang: byLang, ...(raw ? { raw } : {}), at: Date.now() });
      localStorage.setItem('shopping-list', JSON.stringify(list));
      say(tc('tools.added', { n: byLang[locale].length }));
      confirmOn(e.currentTarget as HTMLElement); paintCounts('shopping');
      // с вход: и в профила; без връзка остава в браузъра до следващото отваряне на списъка
      if (root.querySelector('[data-sync]')) import('./shopping-store').then((m) => m.syncShopping()).catch(() => {});
    } catch { say(tc('tools.addFail')); }
  });
}
