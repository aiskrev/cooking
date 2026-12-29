// Прозорецът „Добави в седмичното меню“: ден, хранене, хора. Заета позиция се заменя само след изрично „Замени“.
import { localeInfo } from '../i18n';
import { hrefc, locale } from '../i18n/client';
import { tMenu } from '../i18n/features/menu';
import { addDays, dateText, today } from '../lib/menu/dates';
import { MEALS, keyOf, put, type Meal } from '../lib/menu/model';
import { byId, loadKitchen } from './kitchen-data';
import { loadMenu, saveMenu } from './menu-store';
import menuCss from '../styles/menu.css?url';

/** Стиловете на прозореца идват с него, а не с всяка страница: иначе бавят първото показване */
const styled = new Promise<void>((done) => {
  if ([...document.styleSheets].some((s) => s.href && new URL(s.href).pathname === new URL(menuCss, location.href).pathname)) return done();
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = menuCss; l.onload = l.onerror = () => done();
  document.head.append(l);
});

const x = (k: Parameters<typeof tMenu>[1], p?: Record<string, string | number>) => tMenu(locale, k, p);
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const n = Object.assign(document.createElement(tag), props) as HTMLElementTagNameMap[K]; n.append(...kids); return n; };

export async function openAdd(id: string): Promise<void> {
  await styled;
  document.querySelector('[data-mn-adder]')?.remove();
  const back = document.activeElement as HTMLElement | null, { menu } = loadMenu(), start = today();
  const day = el('select', { name: 'day' }, ...Array.from({ length: 14 }, (_, i) => { const d = addDays(start, i); return el('option', { value: d, textContent: dateText(d, localeInfo[locale].intl) }); }));
  const meal = el('select', { name: 'meal' }, ...MEALS.map((m) => el('option', { value: m, textContent: x(`meal.${m}`) })));
  meal.value = 'dinner';
  const n = el('input', { type: 'number', min: '1', max: '24', inputMode: 'numeric', value: String(menu.people.dinner), name: 'people' });
  meal.addEventListener('change', () => { n.value = String(menu.people[meal.value as Meal]); reset(); });
  const out = el('p', {}); out.setAttribute('role', 'status'); out.setAttribute('aria-live', 'polite');
  const save = el('button', { type: 'submit', className: 'btn', textContent: x('add.save') });
  const link = el('a', { href: hrefc('menu'), textContent: x('add.view') });
  const close = el('button', { type: 'button', className: 'link-btn', textContent: x('close') });
  const title = el('h2', { id: 'mn-add-h', textContent: x('add.title') });
  const form = el('form', { noValidate: true }, el('label', {}, x('add.day'), day), el('label', {}, x('add.meal'), meal), el('label', {}, x('people'), n), save, out, link);
  const box = el('dialog', { className: 'mn-dialog' }, el('div', { className: 'mn-dialog-head' }, title, close), form);
  box.dataset.mnAdder = ''; box.setAttribute('aria-labelledby', 'mn-add-h');
  let replace = false;
  const reset = () => { replace = false; save.textContent = x('add.save'); out.textContent = ''; };
  day.addEventListener('change', reset);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const now = loadMenu().menu, key = keyOf(day.value, meal.value as Meal), people = Math.round(Number(n.value));
    const change = put(now, key, id, people, replace);
    const slot = x('slot.name', { day: dateText(day.value, localeInfo[locale].intl), meal: x(`meal.${meal.value as Meal}`) });
    if (!change.ok) {
      const old = now.slots[key]?.r ?? '';
      let name = old;
      try { name = byId(await loadKitchen()).get(old)?.n ?? old; } catch { /* остава идентификаторът */ }
      out.textContent = x(change.reason === 'locked' ? 'add.locked' : 'add.taken', { title: name });
      if (change.reason === 'occupied') { replace = true; save.textContent = x('add.replace'); }
      return;
    }
    const next = meal.value === 'extra' ? { ...change.menu, extra: 1 as const } : change.menu;
    const ok = saveMenu(next);
    replace = false; save.textContent = x('add.save');
    out.textContent = ok ? x('add.done', { slot }) : x('add.fail');
    // без запис другата страница няма да го види – не се представя за успех
    if (!ok) return;
  });
  close.addEventListener('click', () => box.close());
  box.addEventListener('close', () => { box.remove(); back?.focus?.({ preventScroll: true }); });
  document.body.append(box);
  box.showModal(); day.focus();
}
