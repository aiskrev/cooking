// Режим А: информационно известие. „Разбрах“ само го скрива – не е съгласие и не разрешава нищо.
import { NOTICE_KEY, noticeSeen, noticeValue } from '../lib/consent/state';
import { hideCard, showCard } from './bottom-card';

const box = document.querySelector<HTMLElement>('[data-cookie-notice]');
let raw: string | null = null;
try { raw = localStorage.getItem(NOTICE_KEY); } catch { /* без съхранение известието се показва при всяко отваряне */ }
if (box && !noticeSeen(raw, Number(box.dataset.days) || 365)) {
  showCard(box);
  box.querySelector('[data-cookie-ok]')?.addEventListener('click', () => {
    try { localStorage.setItem(NOTICE_KEY, noticeValue()); } catch { /* */ }
    const focused = box.contains(document.activeElement);
    hideCard(box);
    // фокусът не бива да изчезва със скрития бутон: продължава от съдържанието
    if (focused) document.getElementById('main')?.focus({ preventScroll: true });
  });
  // затворено в друг раздел
  addEventListener('storage', (e) => { if (e.key === NOTICE_KEY && noticeSeen(e.newValue, 365)) hideCard(box); });
}
