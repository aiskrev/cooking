// §23 Режим „разказ“: поредица от снимките с етап, подписи BG/EN, стъпка и alt. Записва само тези полета.
import { api, toast, el } from '/admin/assets/admin.js';

const root = document.getElementById('story');
if (root) {
  const slug = root.dataset.slug, canEdit = root.dataset.edit === '1';
  const HINTS = ['Продукти', 'Подготовка', 'Обработка', 'Готвене', 'Междинна стъпка', 'Завършване', 'Детайл', 'Поднасяне', 'Финален щрих', 'Готово ястие'];
  const pad = (n) => String(n).padStart(2, '0');
  let M = null, dirty = false;
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  root.addEventListener('input', () => { dirty = true; });
  const load = async () => {
    try { M = await api(`/admin/api/recipes/${encodeURIComponent(slug)}/photos/story`, { method: 'GET' }); draw(); }
    catch (e) { root.replaceChildren(el('p', { class: 'badge bad' }, e.message)); }
  };
  function draw() {
    const dl = el('datalist', { id: 'stage-hints' }, HINTS.map((h) => el('option', { value: h })));
    if (!M.items.length) { root.replaceChildren(el('div', { class: 'empty' }, 'Рецептата още няма снимки.')); return; }
    const rows = M.items.map((it) => {
      const id = (k) => `st-${k}-${it.n}`;
      const field = (k, label, input) => el('div', { class: 'field' }, el('label', { for: id(k) }, label), input);
      const stage = el('input', { id: id('stage'), list: 'stage-hints', value: it.stage, maxlength: 60, placeholder: HINTS[it.n - 1] ? `напр. ${HINTS[it.n - 1]}` : 'Заглавие на етапа', disabled: !canEdit });
      const cap = el('textarea', { id: id('cap'), rows: 2, maxlength: 300, disabled: !canEdit }); cap.value = it.caption;
      const capEn = el('textarea', { id: id('capen'), rows: 2, maxlength: 300, disabled: !canEdit || !it.enKnown, title: it.enKnown ? '' : 'Снимката още не е в английския превод' }); capEn.value = it.captionEn;
      const alt = el('textarea', { id: id('alt'), rows: 2, maxlength: 300, disabled: !canEdit }); alt.value = it.placeholder ? '' : it.alt;
      alt.placeholder = it.placeholder ? 'Чака описание – опишете какво се вижда' : '';
      const step = el('select', { id: id('step'), disabled: !canEdit }, el('option', { value: '' }, '— без стъпка —'), M.steps.map((s) => el('option', { value: String(s.n), ...(it.step === s.n ? { selected: true } : {}) }, `Стъпка ${s.n}${s.text ? ': ' + s.text : ''}`)));
      const li = el('li', { class: 'story-row card', 'data-file': it.file },
        el('div', { class: 'story-no', 'aria-hidden': 'true' }, pad(it.n)),
        el('img', { loading: 'lazy', src: `/admin/media/thumb/${encodeURIComponent(slug)}/${encodeURIComponent(it.file)}`, alt: it.placeholder ? it.file : it.alt }),
        el('div', { class: 'story-fields' },
          el('h2', { class: 'h3' }, `${pad(it.n)} — `, el('span', { class: 'story-title' }, it.stage || 'без заглавие на етапа')),
          field('stage', 'Заглавие на етапа', stage), field('step', 'Стъпка от приготвянето', step),
          field('cap', 'Подпис (български)', cap), field('capen', M.hasEnglish ? 'Подпис (английски)' : 'Подпис (английски) – няма превод', capEn),
          field('alt', 'Описание (alt)', alt), el('p', { class: 'muted small' }, it.file)));
      stage.addEventListener('input', () => { li.querySelector('.story-title').textContent = stage.value.trim() || 'без заглавие на етапа'; });
      li._altCleared = () => !it.placeholder && !!it.alt && !alt.value.trim();
      li._read = () => ({ file: it.file, stage: stage.value, caption: cap.value, alt: alt.value.trim() || (it.placeholder ? '' : it.alt), step: step.value, ...(it.enKnown ? { captionEn: capEn.value } : {}) });
      return li;
    });
    const list = el('ol', { class: 'story-list', 'aria-label': 'Снимките като поредица' }, rows);
    const save = el('button', { type: 'button', class: 'btn', id: 'story-save' }, 'Запази разказа');
    save.addEventListener('click', async () => {
      const items = rows.map((x) => x._read()), at = new Map();
      for (const [i, it] of items.entries()) {
        if (it.step && at.has(it.step)) { toast(`Стъпка ${it.step} е избрана за две снимки: ${pad(at.get(it.step) + 1)} и ${pad(i + 1)}. Оставете я само при едната.`, true); return; }
        at.set(it.step, i);
      }
      const blank = rows.map((x, i) => (x._altCleared() ? pad(i + 1) : '')).filter(Boolean);
      save.disabled = true;
      try {
        const r = await api(`/admin/api/recipes/${encodeURIComponent(slug)}/photos/story`, { method: 'PUT', json: { items, expectedMtime: M.mtime } });
        M = r.model; dirty = false; draw();
        toast('Разказът е запазен.' + (blank.length ? ` Описанието (alt) не може да е празно – при снимка ${blank.join(', ')} остава старото.` : '') + (r.enSkipped ? ` ${r.enSkipped} английски подписа не са записани – снимките още не са в превода.` : ''));
      } catch (e) { toast(e.message, true); save.disabled = false; }
    });
    root.replaceChildren(dl, el('p', { class: 'muted', role: 'status' }, `${M.items.length} снимки в разказа · ${M.steps.length} стъпки в рецептата.`), list, canEdit ? el('div', { class: 'btn-row story-actions' }, save) : el('p', { class: 'muted' }, 'Само преглед – нямате право да променяте снимките.'));
  }
  load();
}
