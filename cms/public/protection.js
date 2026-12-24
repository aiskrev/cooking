// Защита на медията: запис на глобалните настройки и по-снимка преглед на знака (живо обновяване на публичния преглед).
import { api, toast } from '/admin/assets/admin.js';

const num = (v) => (v === '' || v === null ? undefined : Number(v));

document.querySelector('[data-protection]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, btn = f.querySelector('[type=submit]'); btn.disabled = true;
  const out = { roleMax: {} };
  for (const el of f.elements) {
    if (!el.name || el.disabled) continue;
    if (el.name.startsWith('roleMax.')) out.roleMax[el.name.slice(8)] = Number(el.value);
    else if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'number') out[el.name] = el.name === 'copyrightYearStart' ? (el.value === '' ? null : Number(el.value)) : Number(el.value);
    else out[el.name] = el.value;
  }
  try { const r = await api('/admin/api/media-protection', { method: 'PUT', json: out }); toast(r.changed.length ? 'Запазено. Нови производни ще се направят при следващото публикуване.' : 'Няма промени.'); }
  catch (err) { toast(err.message, true); } finally { btn.disabled = false; }
});

const wm = document.querySelector('[data-wm-image]');
if (wm) {
  const { slug, file } = wm.dataset;
  const img = document.getElementById('wm-public');
  const read = () => {
    const o = {};
    for (const n of ['position', 'mode']) o[n] = wm.elements[n].value;
    for (const n of ['scale', 'opacity', 'dx', 'dy']) o[n] = num(wm.elements[n].value);
    o.secondary = wm.elements.secondary.checked;
    return o;
  };
  let t;
  const refresh = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const o = read(), q = new URLSearchParams({ role: wm.elements.role.value });
      for (const [k, v] of Object.entries(o)) if (v !== undefined) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : v);
      img.src = `/admin/media/wm-preview/${encodeURIComponent(slug)}/${encodeURIComponent(file)}?${q}`;
    }, 250);
  };
  wm.addEventListener('input', (e) => { if (!['role', 'custom'].includes(e.target.name)) wm.elements.custom.checked = true; refresh(); }); // промяна тук = собствена настройка, иначе „Запази“ би я пропуснал
  wm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = wm.querySelector('[type=submit]'); btn.disabled = true;
    try {
      const override = wm.elements.custom.checked ? Object.fromEntries(Object.entries(read()).filter(([, v]) => v !== undefined)) : null;
      await api(`/admin/api/recipes/${encodeURIComponent(slug)}/media/${encodeURIComponent(file)}/watermark`, { method: 'PUT', json: { override } });
      toast('Запазено. Ще се види на сайта след публикуване.');
    } catch (err) { toast(err.message, true); } finally { btn.disabled = false; }
  });
  wm.querySelector('[data-reset]')?.addEventListener('click', async () => {
    try { await api(`/admin/api/recipes/${encodeURIComponent(slug)}/media/${encodeURIComponent(file)}/watermark`, { method: 'PUT', json: { override: null } }); toast('Върнато към глобалните настройки.'); setTimeout(() => location.reload(), 400); }
    catch (err) { toast(err.message, true); }
  });
}
