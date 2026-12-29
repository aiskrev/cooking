// Раздел „Проба в кухня“ в редактора: запис за действително сготвена рецепта, история и бележка „кадърът показва друго“.
// Всичко тук се записва веднага и отделно от текста на рецептата; на сайта се вижда след публикуване.
import { api, toast, promptDialog, el } from '/admin/assets/admin.js';

const day = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' });
const moment = (ms) => new Date(ms).toLocaleDateString('bg-BG', { day: 'numeric', month: 'short', year: 'numeric' });
const STATE = {
  none: ['', 'Още няма записана проба. На страницата пише точно това.'],
  current: ['ok', 'Сготвена е по сегашния текст.'],
  edited: ['ok', 'Сготвена е; след това текстът е уточнен, без да се променя готвенето.'],
  changes: ['warn', 'Последната проба е показала, че текстът трябва да се поправи. След поправката е нужна нова проба.'],
};
const LIST = 'list-style:none;margin:0 0 1rem;padding:0';
let n = 0;
const field = (label, input, hint) => { input.id = `or-${++n}`; const h = hint && el('div', { class: 'hint', id: input.id + '-h' }, hint); if (h) input.setAttribute('aria-describedby', h.id); return el('div', { class: 'field' }, el('label', { for: input.id }, label), input, h); };

export function originSection({ slug, isNew, canWrite, isDirty, photoLabel, thumb }) {
  const box = el('div', { 'data-origin': '' }, el('p', { class: 'muted' }, isNew ? 'Запазете рецептата, за да записвате проби.' : 'Зареждане…'));
  const root = el('section', { class: 'card', id: 'proba', 'aria-labelledby': 'proba-h' }, el('h2', { id: 'proba-h' }, 'Проба в кухня и разлики в снимките'), box);
  if (isNew) return root;
  const url = `/admin/api/recipes/${encodeURIComponent(slug)}`;
  let cur;
  const send = async (path, json, done, method = 'POST') => {
    try { const r = await api(url + path, { method, json }); toast(done); draw(r.origin); box.querySelector('[data-state]').focus(); return true; }
    catch (e) { toast(e.message, true); if (e.data?.conflict) load(); return false; }
  };
  const load = () => api(`${url}/origin`, { method: 'GET' }).then(draw).catch((e) => box.replaceChildren(el('div', { class: 'notice bad', role: 'alert' }, `Разделът не се зареди: ${e.message} `), el('button', { type: 'button', class: 'btn small ghost', onclick: load }, 'Опитайте отново')));
  const blocked = () => { if (!isDirty()) return false; toast('Първо запазете рецептата: пробата се отнася за записания текст.', true); return true; };

  function history(o) {
    if (!o.trials.length) return null;
    return el('ul', { style: LIST, 'data-trials': '' }, o.trials.map((x) => el('li', { 'data-trial': x.id, style: 'padding:.6rem 0;border-top:1px solid var(--line)' },
      el('div', {}, `${day(x.on)}, за ${x.servings} ${x.servings === 1 ? 'порция' : 'порции'} `, el('span', { class: `badge ${x.revoked ? 'bad' : x.result === 'ok' ? 'ok' : 'warn'}` }, x.revoked ? 'Оттеглена' : x.result === 'ok' ? 'Става по текста' : 'Текстът се поправя')),
      el('p', { style: 'margin:.25rem 0;white-space:pre-line;overflow-wrap:anywhere' }, x.basis),
      el('p', { class: 'muted small', style: 'margin:0' }, `${x.cookedBy ? `Готви: ${x.cookedBy}. ` : ''}Записа: ${x.createdBy}, ${moment(x.createdAt)}.`),
      x.kept ? el('p', { class: 'muted small', style: 'margin:0' }, `Потвърдена след редакция: ${x.kept.note} (${x.kept.by}, ${moment(x.kept.at)})`) : null,
      x.revoked ? el('p', { class: 'muted small', style: 'margin:0' }, `Причина: ${x.revoked.reason} (${x.revoked.by}, ${moment(x.revoked.at)})`)
        : canWrite ? el('button', { type: 'button', class: 'btn small ghost', 'data-revoke': x.id, onclick: async () => {
          const reason = await promptDialog(`Пробата от ${day(x.on)} остава в историята, но вече няма да важи и да се показва на сайта.`, '', { ok: 'Оттегли', label: 'Причина' });
          if (reason != null) await send(`/trials/${x.id}/revoke`, { reason }, 'Пробата е оттеглена.');
        } }, 'Оттегли') : null)));
  }
  function trialForm(o) {
    const on = el('input', { type: 'date', name: 'on', required: true, max: new Date(Date.now() + 864e5).toISOString().slice(0, 10) });
    const servings = el('input', { type: 'number', name: 'servings', min: 1, max: 500, step: 1, required: true, value: o.servings });
    const result = el('select', { name: 'result', required: true }, el('option', { value: '' }, 'Изберете'), el('option', { value: 'ok' }, 'Рецептата става по текста'), el('option', { value: 'changes' }, 'Текстът трябва да се поправи'));
    const basis = el('textarea', { name: 'basis', rows: 3, required: true, minlength: 10, maxlength: 2000 }), by = el('input', { type: 'text', name: 'cookedBy', maxlength: 120, autocomplete: 'off' });
    return el('form', { 'data-trial-form': '', onsubmit: async (e) => {
      e.preventDefault(); if (blocked()) return;
      const b = e.submitter; if (b) b.disabled = true;
      await send('/trials', { on: on.value, servings: Number(servings.value), result: result.value, basis: basis.value, cookedBy: by.value, rev: o.rev }, 'Пробата е записана. На сайта се вижда след публикуване.');
      if (b) b.disabled = false;
    } }, el('h3', {}, 'Нова проба'),
    field('Сготвена на', on), field('За колко порции', servings), field('Резултат', result),
    field('Основание', basis, 'Какво е сготвено, какво е измерено и какво се е видяло. Остава само тук – не се публикува.'),
    field('Кой е готвил (по желание)', by, 'Остава само тук – не се публикува.'),
    el('button', { type: 'submit', class: 'btn' }, 'Запиши пробата'));
  }
  function notes(o) {
    const saved = Object.fromEntries(o.notes.map((x) => [x.file, x]));
    const sel = el('select', {}, el('option', { value: '' }, 'Изберете снимка'), o.files.map((f) => el('option', { value: f }, `${photoLabel(f)}${saved[f] ? ' – с бележка' : ''}`)));
    const bg = el('textarea', { rows: 2, maxlength: 400, lang: 'bg' }), en = el('textarea', { rows: 2, maxlength: 400, lang: 'en' }), img = el('img', { class: 'thumb', alt: '', hidden: true });
    sel.addEventListener('change', () => { bg.value = saved[sel.value]?.bg ?? ''; en.value = saved[sel.value]?.en ?? ''; img.hidden = !sel.value; if (sel.value) img.src = thumb(sel.value); });
    return [
      el('h3', {}, 'Кадърът показва друго'),
      el('p', { class: 'muted small' }, 'Ако снимка се разминава с текста (друга гарнитура, друг продукт, друга степен на изпичане), напишете какво да следва читателят. Бележката излиза на страницата на двата езика.'),
      o.inTips.length ? el('div', { class: 'notice', role: 'note', 'data-in-tips': '' }, 'Вече се показва от „Съвети от шефа“: ', o.inTips.join(' ')) : null,
      o.notes.length ? el('ul', { style: LIST, 'data-photo-notes': '' }, o.notes.map((x) => el('li', { 'data-file': x.file, style: 'padding:.6rem 0;border-top:1px solid var(--line)' },
        el('div', {}, x.missing ? `${x.file} ` : `${photoLabel(x.file)} `, x.missing ? el('span', { class: 'badge warn' }, 'снимката вече я няма – не се показва') : null),
        el('p', { style: 'margin:.25rem 0' }, x.bg), el('p', { class: 'muted', lang: 'en', style: 'margin:0' }, x.en),
        canWrite ? el('div', { class: 'btn-row' }, x.missing ? null : el('button', { type: 'button', class: 'btn small ghost', onclick: () => { sel.value = x.file; sel.dispatchEvent(new Event('change')); bg.focus(); } }, 'Поправи'),
          el('button', { type: 'button', class: 'btn small ghost', 'data-note-remove': x.file, onclick: () => send('/photo-notes', { file: x.file, bg: '', en: '' }, 'Бележката е премахната.', 'PUT') }, 'Премахни')) : null))) : null,
      canWrite && o.files.length ? el('form', { 'data-note-form': '', onsubmit: async (e) => {
        e.preventDefault(); if (!sel.value) { toast('Изберете снимка.', true); sel.focus(); return; }
        if (!bg.value.trim() && !en.value.trim()) { toast('Напишете бележката на двата езика.', true); bg.focus(); return; }
        const b = e.submitter; if (b) b.disabled = true;
        await send('/photo-notes', { file: sel.value, bg: bg.value, en: en.value }, 'Бележката е записана. На сайта се вижда след публикуване.', 'PUT'); if (b) b.disabled = false;
      } }, field('Снимка', sel), img, field('Бележка на български', bg), field('Бележка на английски', en), el('button', { type: 'submit', class: 'btn' }, 'Запиши бележката')) : null,
    ];
  }
  function draw(o) {
    cur = o;
    const stale = o.state === 'stale', [level, msg] = stale ? ['warn', `Нужна е повторна проба. След последната са променени: ${o.changed.join(', ')}.`] : STATE[o.state];
    const last = o.trials.find((x) => !x.revoked);
    box.replaceChildren(...[
      el('div', { class: `notice ${level}`, role: 'status', tabindex: '-1', 'data-state': o.state }, msg),
      el('p', { class: 'muted small' }, 'Записвайте само проба, която наистина е сготвена. „Проверена по източник“ в основните данни е друго нещо.'),
      stale && canWrite ? el('button', { type: 'button', class: 'btn ghost', 'data-keep': '', onclick: async () => {
        if (blocked()) return;
        const note = await promptDialog('Ползвайте това само когато промяната не засяга готвенето – например поправена дума. При друго количество, време или температура запишете нова проба.', '', { ok: 'Потвърди', label: 'Защо готвенето е същото' });
        if (note != null) await send(`/trials/${last.id}/keep`, { note, rev: cur.rev }, 'Потвърдено: пробата продължава да важи.');
      } }, 'Промяната не засяга готвенето') : null,
      history(o), canWrite ? trialForm(o) : null, ...notes(o),
    ].filter(Boolean));
  }
  document.addEventListener('recipe:saved', load); // записан е нов текст → състоянието може да е друго
  load();
  return root;
}
