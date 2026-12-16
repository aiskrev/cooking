// Режим Б: картата с трите избора и прозорецът „Настройки на бисквитките“. Самото спиране и пускане на услуги е в manager.ts.
import { createManager } from '../lib/consent/manager';
import { needsDecision, type Choices, type ConsentState, type DecisionMethod } from '../lib/consent/state';
import type { ClientConfig, OptionalCategoryId } from '../lib/consent/types';
import { hideCard, showCard } from './bottom-card';

const dialog = document.querySelector<HTMLDialogElement>('[data-consent-dialog]');
const banner = document.querySelector<HTMLElement>('[data-consent-banner]');
if (dialog && banner) {
  const manager = createManager(JSON.parse(dialog.dataset.config!) as ClientConfig);
  const boxes = [...dialog.querySelectorAll<HTMLInputElement>('[data-consent-category]')];
  const status = document.querySelector<HTMLElement>('[data-consent-status]')!;
  const currentEl = dialog.querySelector<HTMLElement>('[data-consent-current]')!;
  const withdraw = dialog.querySelector<HTMLElement>('[data-consent="withdrawn"]')!;

  const paint = (s: ConsentState) => {
    for (const b of boxes) b.checked = s.granted.includes(b.dataset.consentCategory as OptionalCategoryId);
    withdraw.hidden = s.granted.length === 0;
    const d = currentEl.dataset;
    const names = boxes.filter((b) => b.checked).map((b) => b.closest('label')!.textContent!.trim());
    currentEl.textContent = needsDecision(s) ? d.none! : `${d.label} ${names.length ? `${d.on} ${names.join(', ')}` : d.off}`;
    if (needsDecision(s)) { if (banner.hidden) showCard(banner); } else if (!banner.hidden) hideCard(banner);
  };
  manager.onChange(paint);
  paint(manager.state());

  document.querySelectorAll<HTMLElement>('[data-consent-open]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => { paint(manager.state()); dialog.showModal(); });
  });
  // „Затвори“, Esc и щракване извън прозореца не записват нищо
  dialog.querySelector('[data-consent-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  document.querySelectorAll<HTMLElement>('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    const choices: Choices = {};
    for (const i of boxes) choices[i.dataset.consentCategory as OptionalCategoryId] = i.checked;
    const fromBanner = banner.contains(b);
    if (dialog.open) dialog.close();
    manager.decide(b.dataset.consent as DecisionMethod, choices);
    status.textContent = status.dataset.saved!;
    // бутонът, от който е отворен прозорецът, може вече да е скрит заедно с картата
    if (fromBanner || !document.activeElement || document.activeElement === document.body) document.getElementById('main')?.focus({ preventScroll: true });
  }));
}
