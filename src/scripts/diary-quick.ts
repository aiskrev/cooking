// F17: бърз запис от рецептата („Сготвих“ без профил и краят на режим „Готвене“). Зарежда се чак при натискане.
import { hrefc, locale } from '../i18n/client';
import { tDiary } from '../i18n/features/diary';
import { makeEntry, recentSame, REPEAT_GUARD_MS } from '../lib/diary/model';
import { api, getMe, hasSessionHint } from './account';
import { guestStore } from './diary-store';

const link = (id: string) => `${hrefc('diary')}#e-${id}`;

/** Запис в дневника на госта; второ натискане веднага след това не прави нов */
export async function recordGuest(recipe: string, title: string, servings: number | null) {
  const now = Date.now(), had = recentSame((await guestStore.load()).entries, recipe, now);
  if (had) return { text: tDiary(locale, 'quick.again'), link: { href: link(had.id), label: tDiary(locale, 'quick.open') } };
  const e = makeEntry({ recipe, titles: { [locale]: title }, servings }, now);
  const kept = await guestStore.save(e);
  return { text: tDiary(locale, kept ? 'quick.saved' : 'memory'), link: { href: link(e.id), label: tDiary(locale, 'quick.open') } };
}

let offered = 0;
/** Въпрос след „Завърши“ в режим „Готвене“; нищо не се записва без натискане */
export function offer(box: HTMLElement, recipe: string, title: string, servings: number): void {
  if (Date.now() - offered < REPEAT_GUARD_MS) return;
  offered = Date.now();
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn small secondary', textContent: tDiary(locale, 'quick.add') });
  b.dataset.diaryOffer = '';
  const see = (href: string, label: string) => Object.assign(document.createElement('a'), { href, textContent: label });
  b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      const user = hasSessionHint() ? (await getMe()).user : null;
      if (user) {
        const r = await api<{ uid: string }>(`/api/account/recipes/${recipe}/cooked`, 'POST', { servings });
        box.replaceChildren(`${tDiary(locale, 'quick.done')} `, see(link(r.uid), tDiary(locale, 'quick.see')));
      } else {
        const r = await recordGuest(recipe, title, servings);
        box.replaceChildren(`${r.text} `, see(r.link.href, r.link.label));
      }
      box.querySelector('a')?.focus();
    } catch (err) { b.disabled = false; box.replaceChildren(`${tDiary(locale, 'quick.fail')} ${err instanceof Error ? err.message : ''} `, b); }
  });
  box.replaceChildren(`${tDiary(locale, 'quick.offer')} `, b);
}
