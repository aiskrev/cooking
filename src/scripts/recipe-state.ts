// Състоянието на отворената рецепта: порции и отметнати продукти. Общо за инструментите, режима „готвене“ и функциите, които смятат по порциите.
// Промяна от всяко място минава оттук; слушателите получават 'recipe:scaled' (порции) или 'recipe:checked' (отметки) върху document.
export const MAX_SERVINGS = 24;
export const root = document.querySelector<HTMLElement>('[data-recipe]');
/** Общ идентификатор за двата езика: последният сегмент от адреса */
export const recipeId = location.pathname.split('/').filter(Boolean).pop() ?? '';
export const base = Number(root?.dataset.baseServings || 1);
let servings = base;
const boxes = () => [...(root?.querySelectorAll<HTMLInputElement>('[data-ing] .ing-check') ?? [])];

export const getServings = (): number => servings;
export function setServings(n: number): void {
  const next = Math.max(1, Math.min(MAX_SERVINGS, Math.round(n)));
  if (!Number.isFinite(next) || next === servings) return;
  servings = next;
  document.dispatchEvent(new CustomEvent('recipe:scaled', { detail: servings }));
}
// Смяната на езика пази порциите: връзката носи ?portions=24, а страницата го прилага и го маха от адреса
const asked = Number(new URLSearchParams(location.search).get('portions'));
if (root && Number.isInteger(asked) && asked > 0) {
  const u = new URL(location.href); u.searchParams.delete('portions'); history.replaceState(history.state, '', u);
  document.addEventListener('DOMContentLoaded', () => setServings(asked), { once: true });
}
if (root) document.addEventListener('recipe:scaled', () => document.querySelectorAll<HTMLAnchorElement>('[data-lang-switch] a:not([aria-current])').forEach((a) => {
  const u = new URL(a.href); if (servings === base) u.searchParams.delete('portions'); else u.searchParams.set('portions', String(servings)); a.href = u.href;
}));
export const getChecks = (): number[] => boxes().flatMap((b, i) => (b.checked ? [i] : []));
export function setChecks(list: readonly number[]): void {
  const on = new Set(list);
  boxes().forEach((b, i) => { b.checked = on.has(i); });
  document.dispatchEvent(new CustomEvent('recipe:checked'));
}
root?.addEventListener('change', (e) => { if ((e.target as HTMLElement).matches?.('[data-ing] .ing-check')) document.dispatchEvent(new CustomEvent('recipe:checked')); });
