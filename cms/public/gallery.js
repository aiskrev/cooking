// Визуална подредба на снимките: влачене с мишка/пръст (pointer events), клавиатура, множествен избор, „към позиция“,
// отмяна/връщане, нулиране, запис на сървъра (оптимистична конкурентност) и връщане на предишен ред от ревизия.
// Файловете никога не се преименуват – подредбата е в полето order на всяка снимка.
import { api, ApiError } from '/admin/assets/admin.js';

const pad = (n) => String(n).padStart(2, '0');
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

export function mountGallery({ S, el, toast, confirmDialog, sortedFiles, renumber, markDirty, redrawCards, thumbUrl }) {
  const info = new Map(); // файл -> данни от сървъра (размери, оригинално име…)
  let saved = sortedFiles();
  let past = [], future = [];
  const sel = new Set();
  let revisions = [];
  let focusFile = null;

  const live = el('div', { class: 'sr-only', 'aria-live': 'polite', role: 'status' });
  const status = el('span', { class: 'badge', hidden: true }, 'Непазена подредба');
  const list = el('ol', { class: 'gal', role: 'listbox', 'aria-multiselectable': 'true', 'aria-label': 'Подредба на снимките. Alt и стрелка премества избраната снимка; Home и End отиват в началото и в края.' });
  // Замяна на снимка: същото име → редът, заглавната, стъпките, описанието и подписът остават; старата версия отива в кошчето
  function replacePhoto(file) {
    const inp = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif', hidden: true });
    inp.onchange = async () => {
      const fl = inp.files?.[0]; if (!fl) return;
      const fd = new FormData(); fd.append('file', fl);
      try {
        const res = await fetch(`/admin/api/recipes/${encodeURIComponent(S.slug)}/media/${encodeURIComponent(file)}/replace`, { method: 'POST', headers: { 'x-csrf-token': document.querySelector('meta[name="csrf-token"]').content }, body: fd, credentials: 'same-origin' });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { toast(j.error || 'Снимката не можа да се замени.', true); return; }
        toast(j.needsAltReview ? 'Снимката е заменена. Кадърът е съществено различен – проверете описанието (alt).' : 'Снимката е заменена. Мястото, стъпките и описанието са запазени.');
        if (!dirty()) setTimeout(() => location.reload(), 900); else toast('Презаредете страницата след като запазите подредбата, за да видите новия кадър.');
      } catch { toast('Връзката със сървъра не успя.', true); }
    };
    document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
  }
  const posInput = el('input', { type: 'number', min: '1', value: '1', 'aria-label': 'Позиция', class: 'gal-pos' });
  const revSel = el('select', { 'aria-label': 'Предишна подредба от историята' });

  const btn = (label, fn, extra = {}) => el('button', { type: 'button', class: 'btn small ghost', onclick: fn, ...extra }, label);
  const bUndo = btn('↶ Отмени', () => undo(), { title: 'Ctrl+Z' });
  const bRedo = btn('↷ Върни', () => redo(), { title: 'Ctrl+Y' });
  const bReset = btn('Нулирай към записаното', () => reset());
  const bSave = el('button', { type: 'button', class: 'btn small', onclick: () => save() }, 'Запази подредбата');
  const bSelAll = btn('Избери всички', () => { sortedFiles().forEach((f) => sel.add(f)); draw(); });
  const bSelNone = btn('Изчисти избора', () => { sel.clear(); draw(); });
  const bFirst = btn('⇤ В началото', () => moveSel('first'));
  const bUp = btn('◀ Назад', () => moveSel(-1));
  const bDown = btn('Напред ▶', () => moveSel(1));
  const bLast = btn('В края ⇥', () => moveSel('last'));
  const bTo = btn('Премести на позиция', () => moveSel('to'));

  const bar = el('div', { class: 'gal-bar', role: 'toolbar', 'aria-label': 'Подредба на снимките' },
    el('div', { class: 'btn-row' }, bUndo, bRedo, bReset, bSave, status),
    el('div', { class: 'btn-row' }, bSelAll, bSelNone, bFirst, bUp, bDown, bLast,
      el('label', { class: 'check' }, 'Позиция', posInput), bTo),
    el('div', { class: 'btn-row' }, el('label', { class: 'check' }, 'Върни ред от историята ', revSel), btn('Върни избрания ред', () => restoreRevision())));
  const root = el('div', { class: 'gal-wrap' },
    el('p', { class: 'muted small' }, 'Влачете снимките (мишка или пръст), ползвайте стрелките на клавиатурата (Alt + стрелка премества) или бутоните. Номерът отгоре е мястото във фото-историята на сайта. Заглавната снимка е винаги първа в историята и не се променя от подредбата.'),
    bar, list, live);

  // ---------- Състояние ----------
  const current = () => sortedFiles();
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const dirty = () => !same(current(), saved);
  function apply(order, { record = true, say = '' } = {}) {
    if (same(order, current())) return;
    if (record) { past.push(current()); if (past.length > 100) past.shift(); future = []; }
    renumber(order);
    markDirty();
    if (say) live.textContent = say;
    redrawCards(); draw();
  }
  function undo() { if (!past.length) return; future.push(current()); const o = past.pop(); renumber(o); markDirty(); live.textContent = 'Отменено.'; redrawCards(); draw(); }
  function redo() { if (!future.length) return; past.push(current()); const o = future.pop(); renumber(o); markDirty(); live.textContent = 'Върнато.'; redrawCards(); draw(); }
  function reset() { if (!dirty()) return; apply([...saved].filter((f) => S.files.includes(f)).concat(current().filter((f) => !saved.includes(f))), { say: 'Върнат е записаният ред.' }); }

  // ---------- Преместване ----------
  /** Премества групата `files` (в досегашния им относителен ред) така, че да започва на позиция `index` (0-базирана) в получения списък. */
  function moveGroup(files, index) {
    const cur = current();
    const group = cur.filter((f) => files.includes(f));
    const rest = cur.filter((f) => !files.includes(f));
    const at = Math.max(0, Math.min(rest.length, index));
    const next = [...rest.slice(0, at), ...group, ...rest.slice(at)];
    apply(next, { say: `${group.length > 1 ? group.length + ' снимки са преместени' : 'Снимката е преместена'} на позиция ${at + 1}.` });
    return next;
  }
  function moveSel(how) {
    const files = current().filter((f) => sel.has(f));
    if (!files.length) { toast('Изберете една или повече снимки (отметката горе вляво).', true); return; }
    const cur = current();
    const first = cur.indexOf(files[0]);
    const rest = cur.length - files.length;
    if (how === 'first') moveGroup(files, 0);
    else if (how === 'last') moveGroup(files, rest);
    else if (how === 'to') {
      const p = parseInt(posInput.value, 10);
      if (!Number.isInteger(p) || p < 1 || p > cur.length) { toast(`Въведете позиция от 1 до ${cur.length}.`, true); return; }
      moveGroup(files, p - 1);
    } else {
      // една стъпка: цялата група като блок
      const idxs = files.map((f) => cur.indexOf(f));
      const contiguous = idxs.every((x, i) => i === 0 || x === idxs[i - 1] + 1);
      if (contiguous) moveGroup(files, first + how);
      else if (how < 0) moveGroup(files, Math.max(0, first - 1)); else moveGroup(files, Math.min(rest, idxs[idxs.length - 1] - files.length + 2));
    }
    focusFile = files[0];
    setTimeout(() => list.querySelector(`[data-file="${CSS.escape(focusFile)}"]`)?.focus(), 0);
  }

  // ---------- Запис ----------
  async function save({ force = false } = {}) {
    const order = current();
    try {
      const r = await api(`/admin/api/recipes/${encodeURIComponent(S.slug)}/photos/layout`, { method: 'PUT', json: { order, cover: S.d.cover || undefined, expectedMtime: force ? undefined : S.mtime } });
      S.mtime = r.mtime; saved = r.order; renumber(r.order);
      toast('Подредбата е записана.'); live.textContent = 'Подредбата е записана.';
      await refreshInfo(); draw();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.data?.conflict) {
        const ok = await confirmDialog('Рецептата е променена от друго място, откакто сте я отворили (друг потребител или друг раздел). Да се презапише ли подредбата с вашата версия? При „Отказ“ презаредете страницата, за да видите чуждата промяна.', { ok: 'Презапиши с моя ред', danger: true });
        if (ok) {
          try {
            const m = await api(`/admin/api/recipes/${encodeURIComponent(S.slug)}/photos`, { method: 'GET' });
            const have = new Set(m.items.map((i) => i.file));
            const merged = order.filter((f) => have.has(f)).concat(m.items.map((i) => i.file).filter((f) => !order.includes(f)));
            S.files = m.items.map((i) => i.file);
            const r = await api(`/admin/api/recipes/${encodeURIComponent(S.slug)}/photos/layout`, { method: 'PUT', json: { order: merged, cover: S.d.cover || undefined, expectedMtime: m.mtime } });
            S.mtime = r.mtime; saved = r.order; renumber(r.order); toast('Подредбата е записана.'); redrawCards(); await refreshInfo(); draw();
          } catch (e2) { toast(e2.message, true); }
        }
      } else toast(e.message, true);
    }
  }
  async function restoreRevision() {
    const rev = Number(revSel.value);
    if (!rev) { toast('Изберете подредба от историята.', true); return; }
    if (!(await confirmDialog(`Да се върне ли редът на снимките от ревизия ${rev}? Текущият ред остава в историята и може да се върне.`, { ok: 'Върни реда' }))) return;
    try {
      const r = await api(`/admin/api/recipes/${encodeURIComponent(S.slug)}/photos/layout/restore`, { json: { rev, expectedMtime: S.mtime } });
      S.mtime = r.mtime; saved = r.order; renumber(r.order); if (r.cover) S.d.cover = r.cover;
      past = []; future = [];
      toast('Редът е върнат.'); redrawCards(); await refreshInfo(); draw();
    } catch (e) { toast(e.message, true); }
  }

  // ---------- Данни от сървъра ----------
  async function refreshInfo() {
    if (S.isNew || !S.slug) return;
    try {
      const m = await api(`/admin/api/recipes/${encodeURIComponent(S.slug)}/photos`, { method: 'GET' });
      info.clear(); m.items.forEach((i) => info.set(i.file, i));
      revisions = m.revisions || [];
      revSel.replaceChildren(el('option', { value: '' }, '— изберете —'), ...revisions.map((r) => el('option', { value: String(r.rev) }, `ревизия ${r.rev} · ${new Date(r.created_at).toLocaleString('bg-BG')}${r.author ? ' · ' + r.author : ''}`)));
      draw();
    } catch { /* информацията е допълнителна – подредбата работи и без нея */ }
  }

  // ---------- Изобразяване ----------
  function draw() {
    const order = current();
    list.replaceChildren();
    order.forEach((f, i) => {
      const inf = info.get(f);
      const m = S.d.photos[f] || {};
      const altOk = (m.alt || '').length >= 5 && !(m.alt || '').includes('(добавете описание)');
      const stepNo = S.d.steps.findIndex((s) => s.photo === f);
      const li = el('li', { class: 'gcard' + (sel.has(f) ? ' sel' : ''), role: 'option', tabindex: focusFile === f || (!focusFile && i === 0) ? '0' : '-1', 'aria-selected': sel.has(f) ? 'true' : 'false', 'data-file': f, 'aria-label': `Позиция ${i + 1} от ${order.length}, ${inf?.originalName || f}` });
      const check = el('input', { type: 'checkbox', 'aria-label': `Избери снимка ${i + 1}`, checked: sel.has(f) });
      check.addEventListener('change', () => { check.checked ? sel.add(f) : sel.delete(f); li.classList.toggle('sel', check.checked); li.setAttribute('aria-selected', String(check.checked)); });
      check.addEventListener('click', (e) => e.stopPropagation());
      const handle = el('span', { class: 'ghandle', 'aria-hidden': 'true', title: 'Влачете за преместване' }, '⋮⋮');
      li.append(
        el('div', { class: 'gtop' }, check, el('span', { class: 'gnum', 'aria-hidden': 'true' }, pad(i + 1)), handle),
        el('img', { src: thumbUrl(f), alt: m.alt || '', loading: 'lazy', draggable: 'false' }),
        el('div', { class: 'gmeta' },
          el('div', { class: 'gname', title: inf?.originalName || f }, inf?.originalName || f),
          el('div', { class: 'muted small' }, [inf?.width ? `${inf.width}×${inf.height}` : null, inf?.bytes ? fmtSize(inf.bytes) : null, m.session ? `сесия „${m.session}“` : null].filter(Boolean).join(' · ')),
          el('div', { class: 'gbadges' },
            S.d.cover === f ? el('span', { class: 'badge ok' }, 'Заглавна · герой') : null,
            stepNo >= 0 ? el('span', { class: 'badge info' }, `Стъпка ${stepNo + 1}`) : null,
            altOk ? el('span', { class: 'badge' }, 'alt ✓') : el('span', { class: 'badge warn' }, 'без alt'),
            m.caption ? el('span', { class: 'badge' }, 'подпис ✓') : el('span', { class: 'badge' }, 'без подпис'))),
        el('div', { class: 'gbtns' },
          el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Премести назад', title: 'Назад', onclick: (e) => { e.stopPropagation(); moveGroup([f], i - 1); focusFile = f; setTimeout(() => list.querySelector(`[data-file="${CSS.escape(f)}"]`)?.focus(), 0); } }, '◀'),
          el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Замени снимката със запазено място, стъпки и описание', title: 'Замени', onclick: (e) => { e.stopPropagation(); replacePhoto(f); } }, '⟳'),
          el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Премести напред', title: 'Напред', onclick: (e) => { e.stopPropagation(); moveGroup([f], i + 1); focusFile = f; setTimeout(() => list.querySelector(`[data-file="${CSS.escape(f)}"]`)?.focus(), 0); } }, '▶')));
      list.append(li);
    });
    if (!order.length) list.append(el('li', { class: 'empty' }, 'Още няма снимки.'));
    const d = dirty();
    status.hidden = !d; bSave.disabled = !d; bUndo.disabled = !past.length; bRedo.disabled = !future.length; bReset.disabled = !d;
    posInput.max = String(order.length);
  }

  // ---------- Клавиатура ----------
  list.addEventListener('keydown', (e) => {
    const li = e.target.closest('.gcard'); if (!li || e.target !== li) return;
    const f = li.dataset.file; const order = current(); const i = order.indexOf(f);
    const focusAt = (k) => { const t = list.children[Math.max(0, Math.min(order.length - 1, k))]; focusFile = t?.dataset.file; list.querySelectorAll('.gcard').forEach((x) => x.tabIndex = -1); if (t) { t.tabIndex = 0; t.focus(); } };
    const dir = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (e.altKey && (dir || e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      const files = sel.has(f) && sel.size > 1 ? order.filter((x) => sel.has(x)) : [f];
      const idx = e.key === 'Home' ? 0 : e.key === 'End' ? order.length - files.length : order.indexOf(files[0]) + dir;
      moveGroup(files, idx); focusFile = f;
      setTimeout(() => list.querySelector(`[data-file="${CSS.escape(f)}"]`)?.focus(), 0);
    } else if (dir) { e.preventDefault(); focusAt(i + dir); }
    else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
    else if (e.key === 'End') { e.preventDefault(); focusAt(order.length - 1); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); sel.has(f) ? sel.delete(f) : sel.add(f); li.classList.toggle('sel', sel.has(f)); li.setAttribute('aria-selected', String(sel.has(f))); li.querySelector('input[type=checkbox]').checked = sel.has(f); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  });
  list.addEventListener('focusin', (e) => { const li = e.target.closest?.('.gcard'); if (li) focusFile = li.dataset.file; });

  // ---------- Влачене с pointer events (мишка, пръст, писалка) ----------
  let drag = null;
  const marker = el('li', { class: 'gmarker', 'aria-hidden': 'true' });
  list.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.ghandle'); const li = e.target.closest('.gcard');
    // с мишка се влачи и от самата снимка; img има pointer-events:none, затова се проверява позицията на показалеца, не e.target
    const im = li?.querySelector('img'); const ir = im?.getBoundingClientRect();
    const onPicture = !!ir && e.clientX >= ir.left && e.clientX <= ir.right && e.clientY >= ir.top && e.clientY <= ir.bottom;
    if (!li || (!handle && e.pointerType === 'mouse' && !onPicture)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const f = li.dataset.file;
    const start = { x: e.clientX, y: e.clientY };
    const begin = () => {
      const files = sel.has(f) && sel.size > 1 ? current().filter((x) => sel.has(x)) : [f];
      drag = { f, files, li, target: null, id: e.pointerId };
      try { li.setPointerCapture(e.pointerId); } catch { /* синтетичен или вече освободен показалец */ }
      files.forEach((x) => list.querySelector(`[data-file="${CSS.escape(x)}"]`)?.classList.add('dragging'));
      document.body.classList.add('gal-dragging');
    };
    // на докосване – влачене само от дръжката (така страницата се превърта нормално); с мишка – и от снимката
    if (handle || e.pointerType === 'mouse') { if (handle) e.preventDefault(); drag = { pending: true, start, f, li, begin }; }
  });
  list.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.pending) { if (Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) < 6) return; const { begin } = drag; drag = null; begin(); if (!drag) return; }
    e.preventDefault();
    const items = [...list.querySelectorAll('.gcard:not(.dragging)')];
    let target = items.length; // вмъкване преди елемент с индекс target (сред неподвижните)
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      const sameRow = e.clientY >= r.top && e.clientY <= r.bottom;
      if ((sameRow && e.clientX < r.left + r.width / 2) || e.clientY < r.top) { target = i; break; }
    }
    drag.target = target;
    marker.remove();
    if (items[target]) items[target].before(marker); else list.append(marker);
    // автоматично превъртане при влачене до ръба на екрана
    if (e.clientY < 70) window.scrollBy(0, -18); else if (e.clientY > window.innerHeight - 70) window.scrollBy(0, 18);
  });
  const endDrag = (e, cancel = false) => {
    if (!drag) return;
    if (drag.pending) { drag = null; return; }
    const d = drag; drag = null;
    marker.remove(); document.body.classList.remove('gal-dragging');
    list.querySelectorAll('.dragging').forEach((x) => x.classList.remove('dragging'));
    if (cancel || d.target == null) return;
    moveGroup(d.files, d.target);
    focusFile = d.f;
    setTimeout(() => list.querySelector(`[data-file="${CSS.escape(d.f)}"]`)?.focus(), 0);
  };
  list.addEventListener('pointerup', (e) => endDrag(e));
  list.addEventListener('pointercancel', (e) => endDrag(e, true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag && !drag.pending) endDrag(e, true); });
  list.addEventListener('dragstart', (e) => e.preventDefault());

  const api2 = {
    root, draw, refreshInfo,
    /** Извиква се след качване/изтриване/външна промяна: пази локалния ред и добавя новите снимки в края. */
    sync() { saved = saved.filter((f) => S.files.includes(f)); [...sel].forEach((f) => { if (!S.files.includes(f)) sel.delete(f); }); past = []; future = []; refreshInfo(); draw(); },
    markSaved() { saved = current(); draw(); },
  };
  draw(); refreshInfo();
  return api2;
}
