// Картата „Продължете готвенето“ на началната страница: най-новите започнати рецепти на текущия профил (най-много 2).
import { hrefc, locale } from '../i18n/client';
import { tCook } from '../i18n/features/cook';
import { parseSession } from '../lib/cook/session';
import { getMe, hasSessionHint } from './account';
import { keepAll, onKeepChange } from './keep';
import { isGone } from './gone';

const box = document.querySelector<HTMLElement>('[data-home-resume]'), list = box?.querySelector<HTMLElement>('[data-home-resume-list]');
if (box && list) {
  let owner: string | null = hasSessionHint() ? null : 'guest';
  const draw = () => {
    if (!owner) return;
    const now = Date.now(), prefix = `${owner}:`;
    const items = keepAll('cook-session').flatMap(([sub, raw]) => {
      if (!sub.startsWith(prefix)) return [];
      const s = parseSession(raw, sub.slice(prefix.length), now);
      return s && /^[a-z0-9-]+$/.test(s.id) ? [s] : [];
    }).sort((a, b) => b.at - a.at).slice(0, 2);
    list.replaceChildren(...items.map((s) => {
      const li = document.createElement('li'), a = document.createElement('a'), step = document.createElement('span');
      a.href = hrefc('recipes', s.id); a.textContent = s.titles[locale] ?? s.titles.bg ?? s.titles.en ?? s.id;
      step.className = 'muted small'; step.textContent = tCook(locale, 'home.step', { n: s.step + 1, total: s.keys.length });
      li.append(a, ' ', step); return li;
    }));
    box.hidden = !items.length;
    // рецептата може да е спряна от публикуване: картата не бива да води към липсваща страница
    list.querySelectorAll('a').forEach((a) => void isGone(a.href).then((gone) => { if (gone && a.isConnected) { a.closest('li')!.remove(); box.hidden = !list.childElementCount; } }));
  };
  onKeepChange('cook-session', draw);
  document.addEventListener('account:change', (e) => { const id = (e as CustomEvent<{ id: number } | null>).detail?.id; owner = id ? `u${id}` : 'guest'; draw(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) draw(); });
  if (!owner) void getMe().then((r) => { owner = r.user ? `u${r.user.id}` : 'guest'; draw(); });
  draw();
}
