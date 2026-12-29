// Инструменти към рецептата: порции, копиране на продуктите, списък за пазаруване.
import { tc, locale } from '../i18n/client';
import { tShop } from '../i18n/features/shopping';
import { ingredientLine, type Ing } from '../i18n/ingredients';
import { confirmOn } from './confirm';
import { swapLine } from '../lib/swap/line';
import { base, getChecks, getServings, recipeId, root, setServings } from './recipe-state';
import { activeSwaps, swapsReady } from './swap-store';

type IngData = { titles: Record<string, string | undefined>; lines: Record<string, Ing[] | undefined> };
const ingData: IngData | null = (() => { try { return JSON.parse(document.getElementById('ing-data')?.textContent || 'null'); } catch { return null; } })();

/** Общият списък за пазаруване с данните на тази рецепта – ползва го и „Замени“ */
let api: Promise<typeof import('../lib/shopping/store-api')> | null = null;
export let shop: () => Promise<typeof import('../lib/shopping/store-api')> = () => import('../lib/shopping/store-api');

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
    const swaps = new Map(activeSwaps(recipeId).map((x) => [x.i, x]));
    ings.forEach((li, idx) => {
      const ing = mine[idx], swap = swaps.get(idx);
      if (!ing || (!ing.s && !swap && !li.classList.contains('is-swapped'))) return;
      li.classList.toggle('is-swapped', !!swap);
      const text = li.querySelector<HTMLElement>('.ing-text')!, line = swap ? swapLine(locale, swap, ing, servings, base) : ingredientLine(locale, ing, k);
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
  document.addEventListener('recipe:swapped', render);
  void swapsReady.then(render);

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
  // ---------- списък за пазаруване ----------
  // Общата логика се зарежда чак при нужда: страницата на рецептата не я чака.
  shop = () => (api ??= import('../lib/shopping/store-api').then((m) => {
    if (ingData) m.knowRecipe({ id: recipeId, servings: base, titles: { ...ingData.titles, [locale]: ingData.titles[locale] ?? (document.querySelector('h1')?.textContent ?? recipeId).trim() }, lines: ingData.lines });
    return m;
  }).catch((e) => { api = null; throw e; }));
  const addBtn = root.querySelector<HTMLButtonElement>('[data-add-list]'), again = root.querySelector<HTMLButtonElement>('[data-add-batch]');
  for (const ev of ['pointerenter', 'focus'] as const) addBtn?.addEventListener(ev, () => { shop().catch(() => {}); }, { once: true });
  let busy = false;
  const add = async (btn: HTMLButtonElement, batch?: 'new') => {
    if (busy) return; // двойно натискане не прави втора партида
    busy = true;
    try {
      const servings = getServings(), r = await (await shop()).addToList({ recipeId, servings, items: selected(), batch });
      const portions = tShop.n(locale, 'tools.portions', servings);
      if (!r.ok) { say(r.reason === 'storage' ? tc('tools.addFail') : tShop(locale, 'tools.offline')); return; }
      say(r.status === 'added' ? tc('tools.added', { n: r.lines }) : tShop(locale, r.status === 'batch' ? 'tools.batched' : 'tools.updated', { portions }));
      if (again) again.hidden = r.status === 'added';
      confirmOn(btn);
    } catch { say(tShop(locale, 'tools.offline')); } finally { busy = false; }
  };
  addBtn?.addEventListener('click', () => { void add(addBtn); });
  again?.addEventListener('click', () => { void add(again, 'new'); });
}
