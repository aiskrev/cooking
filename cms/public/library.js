// §29 Медийна библиотека: групов избор и действия между рецепти (преместване / копиране в избрана рецепта).
import { api, toast, confirmDialog } from '/admin/assets/admin.js';

const box = document.getElementById('lib-items');
const bar = document.querySelector('.lib-bar');
if (box && bar) {
  const chks = () => [...box.querySelectorAll('.lib-chk')];
  const chosen = () => chks().filter((c) => c.checked);
  const target = document.getElementById('lib-target');
  const count = document.getElementById('lib-count');
  const bMove = document.getElementById('lib-move'), bCopy = document.getElementById('lib-copy');
  const known = () => [...document.querySelectorAll('#lib-recipes option')].find((o) => o.value === target.value.trim());
  const paint = () => {
    const n = chosen().length, ok = !!known();
    count.textContent = `Избрани: ${n}`;
    bMove.disabled = bCopy.disabled = !n || !ok;
    chks().forEach((c) => c.closest('.lib-card, tr')?.classList.toggle('sel', c.checked));
  };
  box.addEventListener('change', paint);
  target.addEventListener('input', paint);
  document.getElementById('lib-all').addEventListener('click', () => { const all = chks().every((c) => c.checked); chks().forEach((c) => { c.checked = !all; }); paint(); });
  const run = async (mode) => {
    const to = target.value.trim(), opt = known(); if (!opt) return;
    const groups = new Map();
    for (const c of chosen()) { if (c.dataset.slug === to) continue; (groups.get(c.dataset.slug) ?? groups.set(c.dataset.slug, []).get(c.dataset.slug)).push(c.dataset.file); }
    const n = [...groups.values()].reduce((a, g) => a + g.length, 0);
    if (!n) { toast('Избраните снимки вече са в тази рецепта.', true); return; }
    const verb = mode === 'move' ? 'преместят' : 'копират';
    if (!(await confirmDialog(`Да се ${verb} ли ${n === 1 ? 'избраната снимка' : n + ' снимки'} в „${opt.textContent}“? ${mode === 'move' ? 'Те ще бъдат премахнати от досегашните си рецепти (заглавна, стъпки и описания се обработват както в галерията).' : 'Оригиналите остават в досегашните рецепти.'}`, { ok: mode === 'move' ? 'Премести' : 'Копирай' }))) return;
    bMove.disabled = bCopy.disabled = true;
    let ok = 0; const bad = [];
    for (const [from, files] of groups) {
      try { const r = await api(`/admin/api/recipes/${encodeURIComponent(from)}/photos/transfer`, { json: { files, to, mode } }); ok += (r.map ? Object.keys(r.map).length : files.length); }
      catch (e) { bad.push(`${from}: ${e.message}`); }
    }
    toast(bad.length ? `Готово: ${ok}. Неуспешни: ${bad.length} (${bad[0]})` : `${mode === 'move' ? 'Преместени' : 'Копирани'}: ${ok} в „${opt.textContent}“.`, !!bad.length);
    setTimeout(() => location.reload(), bad.length ? 2500 : 900);
  };
  bMove.addEventListener('click', () => run('move'));
  bCopy.addEventListener('click', () => run('copy'));
  paint();
}
