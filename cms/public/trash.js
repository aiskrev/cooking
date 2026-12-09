// Кошче за снимки: търсене, избор и групово връщане / окончателно изтриване.
import { api, toast, confirmDialog } from '/admin/assets/admin.js';

const grid = document.getElementById('trash-grid');
if (grid) {
  const q = document.getElementById('trash-q');
  const count = document.getElementById('trash-count');
  const bRestore = document.getElementById('trash-restore');
  const bPurge = document.getElementById('trash-purge');
  const tInput = document.getElementById('trash-target');
  const bOther = document.getElementById('trash-restore-other');
  const slugOk = () => !!tInput && [...document.querySelectorAll('#trash-recipes option')].some((o) => o.value === tInput.value.trim());
  const cards = () => [...grid.querySelectorAll('.tcard')];
  const chosen = () => cards().filter((c) => !c.hidden && c.querySelector('.tchk')?.checked);
  const item = (c) => JSON.parse(c.dataset.item);
  const paint = () => {
    const n = chosen().length;
    count.textContent = `Избрани: ${n}`;
    if (bRestore) { bRestore.disabled = !n; bRestore.textContent = n ? `Върни избраните (${n})` : 'Върни избраните'; }
    if (bOther) { bOther.disabled = !n || !slugOk(); bOther.textContent = n ? `Върни в тази рецепта (${n})` : 'Върни в тази рецепта'; }
    if (bPurge) { bPurge.disabled = !n; bPurge.textContent = n ? `Изтрий окончателно избраните (${n})` : 'Изтрий окончателно избраните'; }
    cards().forEach((c) => c.classList.toggle('sel', !!c.querySelector('.tchk')?.checked));
  };
  grid.addEventListener('change', paint);
  q?.addEventListener('input', () => {
    const s = q.value.trim().toLowerCase();
    let shown = 0;
    for (const c of cards()) { c.hidden = !!s && !c.dataset.search.includes(s); if (!c.hidden) shown++; }
    document.getElementById('trash-total').textContent = s ? `Намерени: ${shown}` : `${cards().length} в кошчето.`;
    paint();
  });
  document.getElementById('trash-all')?.addEventListener('click', () => {
    const vis = cards().filter((c) => !c.hidden && !c.querySelector('.tchk').disabled);
    const all = vis.every((c) => c.querySelector('.tchk').checked);
    vis.forEach((c) => { c.querySelector('.tchk').checked = !all; });
    paint();
  });
  bRestore?.addEventListener('click', async () => {
    const sel = chosen(); if (!sel.length) return;
    bRestore.disabled = true;
    try {
      const r = await api('/admin/api/media/trash/restore-bulk', { json: { items: sel.map(item) } });
      const bad = r.results.filter((x) => !x.ok);
      toast(bad.length ? `Върнати: ${r.restored}. Не са върнати: ${bad.length} (${bad[0].error})` : `Върнати: ${r.restored}. Снимките са на старите си места.`, !!bad.length);
      setTimeout(() => location.reload(), bad.length ? 2500 : 900);
    } catch (e) { toast(e.message, true); paint(); }
  });
  tInput?.addEventListener('input', paint);
  bOther?.addEventListener('click', async () => {
    const sel = chosen(); if (!sel.length || !slugOk()) return;
    const target = tInput.value.trim();
    bOther.disabled = true;
    try {
      const r = await api('/admin/api/media/trash/restore-bulk', { json: { items: sel.map(item), target } });
      const bad = r.results.filter((x) => !x.ok);
      toast(bad.length ? `Върнати в „${target}“: ${r.restored}. Не са върнати: ${bad.length} (${bad[0].error})` : `Върнати в „${target}“: ${r.restored}. Снимките са последни в галерията.`, !!bad.length);
      setTimeout(() => location.reload(), bad.length ? 2500 : 900);
    } catch (e) { toast(e.message, true); paint(); }
  });
  bPurge?.addEventListener('click', async () => {
    const sel = chosen(); if (!sel.length) return;
    if (!(await confirmDialog(`Да се изтрият ли окончателно ${sel.length === 1 ? 'избраната снимка' : sel.length + ' снимки'}? Това не може да се върне.`, { ok: 'Изтрий окончателно', danger: true }))) return;
    bPurge.disabled = true;
    let ok = 0, fail = 0;
    for (const c of sel) {
      try { await api('/admin/api/media/trash', { method: 'DELETE', json: item(c) }); ok++; } catch { fail++; }
    }
    toast(fail ? `Изтрити: ${ok}. Неуспешни: ${fail}.` : `Изтрити окончателно: ${ok}.`, !!fail);
    setTimeout(() => location.reload(), 900);
  });
  paint();
}
