// V6 Кошче за рецепти: възстановяване (като чернова), безопасно решаване на заети адреси, окончателно изтриване с потвърждение.
import { api, toast, toastAction, confirmDialog, promptDialog } from '/admin/assets/admin.js';

const chks = () => [...document.querySelectorAll('.rt-chk')];
const ids = () => chks().filter((c) => c.checked).map((c) => c.closest('.tcard').dataset.id);
const count = document.getElementById('rt-count'), restoreBtn = document.getElementById('rt-restore');
const paint = () => { const n = ids().length; if (count) count.textContent = `Избрани: ${n}`; if (restoreBtn) restoreBtn.disabled = !n; };
document.addEventListener('change', (e) => { if (e.target.closest('.rt-chk')) paint(); });
document.getElementById('rt-all')?.addEventListener('change', (e) => { chks().forEach((c) => { if (!c.disabled) c.checked = e.target.checked; }); paint(); });

async function restore(list, newSlug) {
  let out;
  try { out = await api('/admin/api/recipe-trash/restore', { json: { ids: list, newSlug } }); } catch (err) { out = err.data?.results ? err.data : null; if (!out) { toast(err.message, true); return; } }
  const taken = out.results.find((r) => r.code === 'slug_taken');
  if (taken && list.length === 1) {
    const s = await promptDialog(`${taken.error}`, `${out.results[0].slug ?? ''}-2`, { ok: 'Възстанови с този адрес', label: 'Нов адрес (малки латински букви, цифри, тирета)' });
    if (s) restore(list, s);
    return;
  }
  if (out.ok) toastAction(`Възстановени като чернова: ${out.done}. На сайта не са, докато не ги публикувате.`, { label: 'Към рецептите', onAction: () => { location.href = '/admin/recipes'; }, ms: 8000 });
  else toast(`Възстановени: ${out.done} от ${out.results.length}. ${out.results.filter((r) => !r.ok).slice(0, 2).map((r) => r.error).join(' · ')}`, true);
  setTimeout(() => location.reload(), out.ok ? 1800 : 4500);
}

restoreBtn?.addEventListener('click', async () => {
  const list = ids(); if (!list.length) return;
  if (await confirmDialog(`Да се възстановят ли ${list.length} рецепти като чернови? Публикуват се отделно.`, { ok: 'Възстанови' })) restore(list);
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-rt]'); if (!b) return;
  const card = b.closest('.tcard'), id = card.dataset.id, title = card.dataset.title, slug = card.dataset.slug;
  if (b.dataset.rt === 'restore') { restore([id]); return; }
  if (b.dataset.rt === 'purge') {
    const t = await promptDialog(`НЕОБРАТИМО: „${title}“ ще бъде изтрита окончателно – съдържание, преводи и оригинални снимки (ако не се ползват от друга рецепта). Резервните копия, направени по-рано, я съдържат според срока си на пазене. За потвърждение въведете адреса „${slug}“:`, '', { ok: 'Изтрий окончателно', label: 'Адрес на рецептата' });
    if (t == null) return;
    try { const r = await api('/admin/api/recipe-trash/purge', { json: { id, confirm: t } }); toast(`Изтрита окончателно. Оригинали: ${r.originalsRemoved} изтрити, ${r.originalsKept} запазени (ползват се другаде).`); setTimeout(() => location.reload(), 1500); } catch (err) { toast(err.message, true); }
  }
});
