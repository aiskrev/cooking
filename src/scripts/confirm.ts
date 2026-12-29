// Кратко потвърждение на бутон СЛЕД успешно записване: знакът се появява и броячът в менюто „подскача“.
// При грешка не се вика – анимацията никога не показва успех, който го няма.
import { motionMode } from './motion-pref';

export function confirmOn(btn: HTMLElement | null, mark = '✓'): void {
  if (!btn) return;
  btn.querySelector('.confirm-mark')?.remove();
  const i = document.createElement('span');
  i.className = 'confirm-mark';
  i.setAttribute('aria-hidden', 'true'); // съобщението за екранните четци е в реда за състояние
  i.textContent = mark;
  btn.append(i);
  const mode = motionMode();
  if (mode === 'full') i.animate([{ opacity: 0, transform: 'scale(0.4) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1.15)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)' });
  else if (mode === 'reduced') i.animate([{ opacity: 0 }, { opacity: 1 }], 140);
  window.setTimeout(() => i.remove(), 1600);
}

/** Ръчните редове в списъка за пазаруване (src/scripts/shopping-local.ts) */
const manualLength = () => { try { const m = JSON.parse(localStorage.getItem('shopping-extra') ?? 'null')?.m; return m && typeof m === 'object' ? Object.values(m).filter((x: any) => x?.t && !x.x).length : 0; } catch { return 0; } };
const listLength = (key: string) => { try { const v = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(v) ? v.length : 0; } catch { return 0; } };
/** Броячите до „Любими“ и „За пазаруване“ в менюто – от списъците в този браузър. */
export function paintCounts(bump?: 'favorites' | 'shopping'): void {
  for (const [name, key] of [['favorites', 'favorites'], ['shopping', 'shopping-list']] as const) {
    const n = listLength(key) + (name === 'shopping' ? manualLength() : 0);
    document.querySelectorAll<HTMLElement>(`[data-nav-count="${name}"]`).forEach((el) => {
      el.hidden = n === 0;
      el.textContent = String(n);
      if (bump === name && n && motionMode() === 'full') el.animate([{ transform: 'none' }, { transform: 'translateY(-3px) scale(1.12)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    });
  }
}
