// Скриптове за Справки/Дубликати/Резервни копия/Внос: сканиране на дубликати, копия, внос със сух преглед.
import { api, toast, confirmDialog, promptDialog } from '/admin/assets/admin.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// бутон data-api с data-method="DELETE" (общият обработчик праща POST)
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-api][data-method="DELETE"]');
  if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  // този обработчик изпреварва общия – затова сам пита за потвърждение (иначе „Изтрий окончателно“ трие без въпрос)
  if (b.dataset.confirm && !(await confirmDialog(b.dataset.confirm, { ok: b.textContent.trim() || 'Да', danger: b.classList.contains('danger') }))) return;
  try { await api(b.dataset.api, { method: 'DELETE', json: b.dataset.body ? JSON.parse(b.dataset.body) : undefined }); location.reload(); } catch (err) { toast(err.message, true); }
}, true);

// ---- Дубликати: сканиране на порции ----
document.querySelector('[data-dup-scan]')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget, out = document.querySelector('[data-dup-progress]');
  btn.disabled = true;
  try {
    for (;;) {
      const r = await api('/admin/api/duplicates/scan', { json: {} });
      out.innerHTML = `Хеширани: <strong>${r.total - r.remaining}</strong> от ${r.total}…`;
      if (!r.remaining) break;
    }
    toast('Сканирането приключи.'); setTimeout(() => location.reload(), 600);
  } catch (err) { toast(err.message, true); btn.disabled = false; }
});

// ---- Категории: ред, родител, корица, архив ----
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-cat-save]');
  if (!b) return;
  const tr = b.closest('tr');
  b.disabled = true;
  try {
    await api('/admin/api/categories/meta', { method: 'PUT', json: { name: b.dataset.catSave, order: tr.querySelector('[data-cat-order]').value, parent: tr.querySelector('[data-cat-parent]').value, cover: tr.querySelector('[data-cat-cover]').value.trim(), archived: tr.querySelector('[data-cat-archived]').checked } });
    toast('Запазено.'); setTimeout(() => location.reload(), 500);
  } catch (err) { toast(err.message, true); b.disabled = false; }
});

// ---- Настройки на сайта ----
document.querySelector('[data-site-settings]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, btn = f.querySelector('[type=submit]'); btn.disabled = true;
  try { const r = await api('/admin/api/site-settings', { method: 'PUT', json: Object.fromEntries(new FormData(f)) }); toast(r.changed.length ? 'Запазено. Ще се види след публикуване.' : 'Няма промени.'); }
  catch (err) { toast(err.message, true); } finally { btn.disabled = false; }
});

// ---- Резервни копия ----
document.querySelector('[data-backup-form]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, btn = f.querySelector('[type=submit]'); btn.disabled = true;
  try {
    const r = await api('/admin/api/backups', { json: { withContent: f.withContent.checked, withOriginals: f.withOriginals.checked } });
    toast(`Копието ${r.name} е създадено и проверено.`); setTimeout(() => location.reload(), 900);
  } catch (err) { toast(err.message, true); btn.disabled = false; }
});
document.addEventListener('click', async (e) => {
  const v = e.target.closest('[data-backup-verify]');
  if (v) {
    v.disabled = true;
    try { const r = await api(`/admin/api/backups/${v.dataset.backupVerify}/verify`, { json: {} }); toast(r.ok ? 'Копието е цяло (SHA-256, integrity_check).' : 'Проблеми: ' + r.problems.join('; '), !r.ok); }
    catch (err) { toast(err.message, true); } finally { v.disabled = false; }
    return;
  }
  const r = e.target.closest('[data-backup-restore]');
  if (r) {
    const name = r.dataset.backupRestore;
    if (!(await confirmDialog(`Рецептите, преводът и таксономията ще бъдат заменени с тези от копието ${name}. Преди това се прави възстановително копие на сегашното състояние. Продължавате ли?`, { ok: 'Продължи', danger: true }))) return;
    const typed = await promptDialog(`За потвърждение въведете името на копието: ${name}`, '', { ok: 'Възстанови', label: 'Име на копието' });
    if (typed == null) return;
    try { const res = await api(`/admin/api/backups/${name}/restore-content`, { json: { confirm: typed.trim() } }); toast(`Готово. Възстановително копие: ${res.recovery}`); setTimeout(() => location.reload(), 1200); }
    catch (err) { toast(err.message, true); }
  }
});

// ---- ZIP внос ----
const zform = document.querySelector('[data-zip-form]');
if (zform) {
  const zout = document.querySelector('[data-zip-result]'), zcommit = zform.querySelector('[data-mode=commit]'), zfile = zform.querySelector('#zipf');
  zfile.addEventListener('change', () => { zcommit.disabled = true; });
  zform.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dry = e.submitter?.dataset.mode !== 'commit';
    if (!zfile.files[0]) { toast('Изберете ZIP файл.', true); return; }
    if (!dry && !(await confirmDialog('Да се създадат ли чернови със снимките им?', { ok: 'Внеси' }))) return;
    const fd = new FormData(); fd.append('file', zfile.files[0]); fd.append('dryRun', dry ? '1' : '0');
    e.submitter.disabled = true;
    try {
      const r = await api('/admin/api/import/zip', { form: fd });
      const L = { create: 'Ще бъде създадена', exists: 'Вече съществува – пропуска се', error: 'Грешка' };
      zout.innerHTML = '<table><thead><tr><th>Рецепта</th><th>Адрес</th><th>Снимки</th><th>Резултат</th><th>Бележки</th></tr></thead><tbody>' + r.plan.map((p) => '<tr><td>' + esc(p.title || p.key) + '</td><td><code>' + esc(p.slug) + '</code></td><td>' + (r.created?.includes(p.slug) ? p.uploaded + ' от ' + p.photos : p.photos) + '</td><td>' + esc(L[p.status]) + (r.created?.includes(p.slug) ? ' ✔ записана' : '') + '</td><td>' + esc([...p.errors, ...p.warnings, ...(p.failed || []).map((f) => f.name + ': ' + f.error)].join('; ')) + '</td></tr>').join('') + '</tbody></table>';
      const n = r.plan.filter((p) => p.status === 'create').length;
      if (dry) { zcommit.disabled = n === 0; toast(n ? 'Сух преглед: ' + n + ' за създаване.' : 'Няма нищо за създаване.', !n); } else { toast('Създадени чернови: ' + r.created.length + '.'); zcommit.disabled = true; }
    } catch (err) { toast(err.message, true); } finally { e.submitter.disabled = dry ? false : true; }
  });
}

// ---- Внос ----
const form = document.querySelector('[data-import-form]');
if (form) {
  const out = document.querySelector('[data-import-result]'), commit = form.querySelector('[data-mode=commit]');
  const fileInput = form.querySelector('#file'), ta = form.querySelector('#txt'), fmt = form.querySelector('#fmt');
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files[0]; if (!f) return;
    ta.value = await f.text(); commit.disabled = true;
    const ext = f.name.split('.').pop().toLowerCase(); if (['json', 'csv', 'md'].includes(ext)) fmt.value = ext;
  });
  ta.addEventListener('input', () => { commit.disabled = true; });
  fmt.addEventListener('change', () => { commit.disabled = true; });
  const show = (r) => {
    const L = { create: 'Ще бъде създадена', exists: 'Вече съществува – пропуска се', error: 'Грешка' };
    out.innerHTML = `<table><thead><tr><th>#</th><th>Рецепта</th><th>Адрес</th><th>Резултат</th><th>Бележки</th></tr></thead><tbody>${r.plan.map((p) => `<tr><td>${p.index + 1}</td><td>${esc(p.title)}</td><td><code>${esc(p.slug)}</code></td><td>${esc(L[p.status])}${r.created?.includes(p.slug) ? ' ✔ записана' : ''}</td><td>${esc([...p.errors, ...p.warnings].join('; '))}</td></tr>`).join('')}</tbody></table>`;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dry = e.submitter?.dataset.mode !== 'commit';
    if (!dry && !(await confirmDialog('Да се създадат ли чернови от всички рецепти със състояние „Ще бъде създадена“?', { ok: 'Внеси' }))) return;
    try {
      const r = await api('/admin/api/import', { json: { format: fmt.value, text: ta.value, dryRun: dry } });
      show(r);
      const n = r.plan.filter((p) => p.status === 'create').length;
      if (dry) { commit.disabled = n === 0; toast(n ? `Сух преглед: ${n} за създаване.` : 'Няма нищо за създаване.', !n); }
      else { toast(`Създадени чернови: ${r.created.length}.`); commit.disabled = true; }
    } catch (err) { toast(err.message, true); }
  });
}

// ---- Работен процес: насрочване и връщане за корекции ----
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-wf-schedule]');
  if (!f) return;
  e.preventDefault();
  const at = new Date(f.querySelector('input').value).getTime();
  if (!Number.isFinite(at)) { toast('Изберете дата и час.', true); return; }
  try { await api(`/admin/api/workflow/${encodeURIComponent(f.dataset.wfSchedule)}/schedule`, { json: { at } }); toast('Насрочено.'); setTimeout(() => location.reload(), 500); } catch (err) { toast(err.message, true); }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-wf-changes]');
  if (!b) return;
  e.preventDefault();
  const note = await promptDialog('Какво трябва да се поправи? (виждат го редакторите)', '', { ok: 'Върни за корекции' });
  if (!note) return;
  try { await api(`/admin/api/workflow/${encodeURIComponent(b.dataset.wfChanges)}/changes`, { json: { note } }); toast('Върната за корекции.'); setTimeout(() => location.reload(), 500); } catch (err) { toast(err.message, true); }
});
