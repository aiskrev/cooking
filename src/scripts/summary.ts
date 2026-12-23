// Оценки и брой коментари по картите на рецептите – само когато има реални данни. Без данни картите остават непроменени.
// Данните са общи за двата езика (по идентификатор на рецептата).
import { tnc, num } from '../i18n/client';

const cards = [...document.querySelectorAll<HTMLElement>('[data-slug][data-rating-slot-host], [data-card][data-slug]')];
const slots = document.querySelectorAll<HTMLElement>('[data-rating-slot]');
if (slots.length || cards.length) {
  fetch('/api/public/summary', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { summary: Record<string, { ratings: number; average: number | null; comments: number }> } | null) => {
      if (!j) return;
      const s = j.summary;
      const paint = (card: HTMLElement) => {
        const d = s[card.dataset.slug!];
        if (!d) return;
        if (d.average != null) card.dataset.rating = String(d.average);
        const slot = card.querySelector<HTMLElement>('[data-rating-slot]');
        if (!slot) return;
        const parts: string[] = [];
        if (d.ratings && d.average != null) parts.push(`★ ${num(d.average)} (${d.ratings})`);
        if (d.comments) parts.push(tnc('community.comment', d.comments));
        if (parts.length) { slot.textContent = parts.join(' · '); slot.hidden = false; }
      };
      document.querySelectorAll<HTMLElement>('[data-slug]').forEach(paint);
      // Карта в „Подбрани рецепти“ е сменила рецептата си: старата оценка се маха
      document.addEventListener('recipe-card:changed', (e) => {
        const card = (e as CustomEvent<HTMLElement>).detail, slot = card.querySelector<HTMLElement>('[data-rating-slot]');
        delete card.dataset.rating;
        if (slot) { slot.hidden = true; slot.textContent = ''; }
        paint(card);
      });
      document.dispatchEvent(new CustomEvent('community:summary', { detail: s }));
    })
    .catch(() => { /* API-то не е налично – сайтът работи и без него */ });
}
