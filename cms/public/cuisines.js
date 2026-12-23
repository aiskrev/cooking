// Кухни: редакция, архивиране, сливане, изтриване.
import { api, toast, confirmDialog, el } from '/admin/assets/admin.js';
const P = JSON.parse(document.getElementById('page-data').textContent);
const reload = () => setTimeout(() => location.reload(), 500);
const run = async (fn, ok) => { try { await fn(); toast(ok); reload(); return true; } catch (e) { toast(e.message, true); return false; } };

document.addEventListener('click', async (e) => {
  const st = e.target.closest('[data-cu-status]');
  if (st) return run(() => api(`/admin/api/cuisines/${st.dataset.cuStatus}/status`, { json: { status: st.dataset.to } }), 'Готово.');
  const del = e.target.closest('[data-cu-delete]');
  if (del) { if (await confirmDialog('Да се изтрие ли кухнята? Изтрива се само кухня без рецепти.', { ok: 'Изтрий', danger: true })) run(() => api(`/admin/api/cuisines/${del.dataset.cuDelete}`, { method: 'DELETE', json: {} }), 'Кухнята е изтрита.'); return; }
  const mg = e.target.closest('[data-cu-merge]');
  if (mg) {
    const id = mg.dataset.cuMerge;
    let cuisines, imp;
    try { [{ cuisines }, imp] = await Promise.all([api('/admin/api/cuisines', { method: 'GET' }), api(`/admin/api/cuisines/${id}/impact`, { method: 'GET' })]); } catch (err) { toast(err.message, true); return; }
    const targets = cuisines.filter((c) => c.id !== id && c.status === 'active');
    const d = document.createElement('dialog'); d.setAttribute('aria-label', 'Сливане на кухни');
    const sel = el('select', { id: 'mg-to' }, targets.map((c) => el('option', { value: c.id }, c.bg)));
    d.append(el('h2', {}, `Слей „${mg.dataset.name}“ в…`),
      el('p', {}, `Засегнати рецепти: ${imp.recipes}${imp.translations ? ` (с английски превод: ${imp.translations})` : ''}. Филтър в сайта: `, el('code', {}, imp.filterUrl.bg), '. Изходната кухня се архивира, не се изтрива.'),
      el('div', { class: 'field' }, el('label', { for: 'mg-to' }, 'Целева кухня'), sel),
      el('div', { class: 'btn-row' }, el('button', { class: 'btn', type: 'button', onclick: async () => { d.close(); d.remove(); run(() => api(`/admin/api/cuisines/${id}/merge`, { json: { into: sel.value } }), 'Кухните са слети.'); } }, 'Слей'),
        el('button', { class: 'btn ghost', type: 'button', onclick: () => { d.close(); d.remove(); } }, 'Отказ')));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return; // Escape също го маха
  }
  const ed = e.target.closest('[data-cu-edit]');
  if (ed) {
    const x = JSON.parse(ed.dataset.cuEdit);
    const f = (id, label, val, extra = {}) => el('div', { class: 'field' }, el('label', { for: id }, label), el(extra.area ? 'textarea' : 'input', { id, value: val ?? '', ...(extra.area ? { rows: 2 } : { type: extra.type || 'text' }), ...(extra.attrs || {}) }, extra.area ? (val ?? '') : null));
    const d = document.createElement('dialog'); d.setAttribute('aria-label', 'Редакция на кухня');
    const region = el('select', { id: 'ce-region' }, Object.entries(P.regions).map(([k, v]) => el('option', { value: k, selected: k === x.region }, v[0])));
    const vis = el('input', { type: 'checkbox', id: 'ce-vis', checked: x.visible });
    d.append(el('h2', {}, `Редакция: ${x.bg}`),
      f('ce-bg', 'Име (BG)', x.bg), f('ce-en', 'Name (EN)', x.en), el('div', { class: 'field' }, el('label', { for: 'ce-region' }, 'Регион'), region),
      f('ce-dbg', 'Описание (BG)', x.descBg, { area: true }), f('ce-den', 'Description (EN)', x.descEn, { area: true }), f('ce-order', 'Ред на показване', x.order, { type: 'number' }),
      el('label', { class: 'check' }, vis, 'Показва се в сайта'),
      el('div', { class: 'btn-row' }, el('button', { class: 'btn', type: 'button', onclick: async (ev) => {
        const btn = ev.currentTarget; btn.disabled = true;
        const body = { bg: d.querySelector('#ce-bg').value, en: d.querySelector('#ce-en').value, region: region.value, descBg: d.querySelector('#ce-dbg').value, descEn: d.querySelector('#ce-den').value, order: d.querySelector('#ce-order').value, visible: vis.checked };
        if (await run(() => api(`/admin/api/cuisines/${x.id}`, { json: body }), 'Запазено.')) d.close(); else btn.disabled = false; // при отказ написаното остава
      } }, 'Запази'), el('button', { class: 'btn ghost', type: 'button', onclick: () => { d.close(); d.remove(); } }, 'Отказ')));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); // Escape също го маха
  }
});
