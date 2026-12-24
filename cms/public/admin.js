// Общи функции на администрацията: заявки с CSRF токен, потвърждения, известия, бутони data-api, формуляри, публикуване.
const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';

export class ApiError extends Error {
  constructor(message, data, status) { super(message); this.data = data; this.status = status; }
}

/** JSON заявка към API-то. Хвърля ApiError със съобщение на български. */
export async function api(url, { method = 'POST', json, form, signal, keepOn401 = false } = {}) {
  const headers = { 'x-csrf-token': csrf() };
  let body;
  if (form) body = form; else if (json !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
  let res;
  try { res = await fetch(url, { method, headers, body, signal, credentials: 'same-origin' }); }
  catch (e) { throw new ApiError('Няма връзка със сървъра.', null, 0); }
  let data = null;
  try { data = await res.json(); } catch { /* не е JSON */ }
  // keepOn401: страницата остава (незаписаните промени не се губят), а извикващият показва как да се влезе отново
  if (res.status === 401) { if (!keepOn401) location.href = '/admin/login?next=' + encodeURIComponent(location.pathname + location.search); throw new ApiError('Сесията е изтекла.', data, 401); }
  if (!res.ok) throw new ApiError(data?.error || `Грешка ${res.status}`, data, res.status);
  return data;
}

let toastTimer;
export function toast(msg, bad = false) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t); }
  t.replaceChildren(document.createTextNode(msg)); t.classList.toggle('bad', bad); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 8000 : 3500);
}

/** Известие с действие (напр. „Отмени“). Остава по-дълго; действието се извиква веднъж. */
export function toastAction(msg, { label = 'Отмени', onAction, bad = false, ms = 10000 } = {}) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t); }
  t.replaceChildren(document.createTextNode(msg + ' '));
  if (onAction) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-act'; b.textContent = label;
    b.addEventListener('click', () => { t.hidden = true; onAction(); }, { once: true });
    t.append(b);
  }
  t.classList.toggle('bad', bad); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

function dialog(build) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    build(d, (v) => { d.close(); d.remove(); resolve(v); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); d.close(); d.remove(); resolve(null); });
    document.body.append(d); d.showModal();
  });
}
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
  return n;
};
export { el };

/** Потвърждение с диалог (Да/Не). */
export const confirmDialog = (message, { ok = 'Да', danger = false } = {}) => dialog((d, done) => {
  d.setAttribute('aria-label', 'Потвърждение');
  const yes = el('button', { class: 'btn ' + (danger ? 'danger' : ''), type: 'button', onclick: () => done(true) }, ok);
  d.append(el('p', {}, message), el('div', { class: 'btn-row' }, yes, el('button', { class: 'btn ghost', type: 'button', onclick: () => done(false) }, 'Отказ')));
  yes.autofocus = true;
}).then((v) => !!v);

/** Диалог с въвеждане на текст; връща низ или null. */
export const promptDialog = (message, value = '', { ok = 'Запази', label = '', type = 'text' } = {}) => dialog((d, done) => {
  const input = el('input', { type, id: 'pd-in', value, autocomplete: 'off' });
  const form = el('form', { onsubmit: (e) => { e.preventDefault(); done(input.value.trim()); } },
    el('p', {}, message), el('div', { class: 'field' }, el('label', { for: 'pd-in' }, label || 'Стойност'), input),
    el('div', { class: 'btn-row' }, el('button', { class: 'btn', type: 'submit' }, ok), el('button', { class: 'btn ghost', type: 'button', onclick: () => done(null) }, 'Отказ')));
  d.append(form); setTimeout(() => input.select(), 0);
});

// ---- Бутони: <button data-api="/admin/api/..." data-body='{"..."}' data-confirm="..."> ----
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-api]');
  if (!b || b.tagName === 'FORM') return;
  e.preventDefault();
  if (b.dataset.confirm && !(await confirmDialog(b.dataset.confirm, { danger: b.classList.contains('danger') }))) return;
  b.disabled = true;
  try {
    const data = await api(b.dataset.api, { json: b.dataset.body ? JSON.parse(b.dataset.body) : {} });
    toast(data?.message ?? (data?.name ? `Копието е създадено: ${data.name}` : 'Готово.'));
    if (!b.hasAttribute('data-no-reload')) setTimeout(() => location.reload(), 500);
  } catch (err) { toast(err.message, true); }
  finally { b.disabled = false; }
});

// ---- Формуляри: <form data-json-form action="/admin/api/..." data-success="..."> ----
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-json-form]');
  if (!f) return;
  e.preventDefault();
  const btn = f.querySelector('[type=submit]'); if (btn) btn.disabled = true;
  try {
    await api(f.getAttribute('action'), { json: Object.fromEntries(new FormData(f)) });
    toast(f.dataset.success || 'Запазено.'); f.reset();
    if (f.hasAttribute('data-reload')) setTimeout(() => location.reload(), 600);
  } catch (err) { toast(err.message, true); }
  finally { if (btn) btn.disabled = false; }
});

// ---- Отговори на коментари ----
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-reply-toggle]');
  if (!t) return;
  const f = document.querySelector(`[data-reply-form="${t.dataset.replyToggle}"]`);
  if (f) { f.hidden = !f.hidden; if (!f.hidden) f.querySelector('textarea')?.focus(); }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-reply-form]');
  if (!f) return;
  e.preventDefault();
  const btn = f.querySelector('[type=submit]'); if (btn?.disabled) return; if (btn) btn.disabled = true;
  try { await api(`/admin/api/comments/${f.dataset.replyForm}/reply`, { json: { body: f.querySelector('textarea').value } }); toast('Отговорът е публикуван.'); setTimeout(() => location.reload(), 500); }
  catch (err) { toast(err.message, true); if (btn) btn.disabled = false; }
});

// ---- Преименуване на категории/етикети ----
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-rename]');
  if (!b) return;
  const to = await promptDialog(`Ново име за „${b.dataset.from}“ (ако вече съществува, двете се обединяват):`, b.dataset.from, { label: 'Ново име' });
  if (!to || to === b.dataset.from) return;
  try { const r = await api('/admin/api/taxonomy/rename', { json: { kind: b.dataset.rename, from: b.dataset.from, to } }); toast(`Променени рецепти: ${r.changed}.`); setTimeout(() => location.reload(), 600); }
  catch (err) { toast(err.message, true); }
});

// ---- Публикуване на сайта ----
const box = document.querySelector('[data-publish-box]');
if (box) {
  const stage = box.querySelector('[data-publish-stage]'), log = box.querySelector('[data-publish-log]'), bar = box.querySelector('.progress i');
  const startBtn = document.querySelector('[data-publish-start]');
  const stages = ['проверка на рецептите', 'сглобяване на сайта', 'индекс за търсене', 'проверка на връзките', 'проверка на структурираните данни', 'проверка на снимките', 'проверка на защитата на снимките', 'проверка на премахнатите рецепти', 'включване'];
  let timer;
  const poll = async () => {
    clearTimeout(timer); // една верига, и когато следенето е пуснато отново
    try {
      const r = await api('/admin/api/publish/status', { method: 'GET' });
      if (!r.job) return;
      box.hidden = false;
      log.textContent = r.log || '';
      log.scrollTop = log.scrollHeight;
      const idx = Math.max(0, stages.indexOf(r.job.stage));
      if (r.job.status === 'running') {
        stage.textContent = `В ход: ${r.job.stage}… (${Math.round((Date.now() - r.job.startedAt) / 1000)} с)`; bar.style.width = Math.round(((idx + 0.5) / stages.length) * 100) + '%';
        if (startBtn) startBtn.disabled = true;
        timer = setTimeout(poll, 3000);
      } else if (r.job.status === 'succeeded') {
        stage.textContent = `Готово – новата версия ${r.job.releaseId || ''} е включена${r.job.finishedAt ? ' в ' + new Date(r.job.finishedAt).toLocaleTimeString('bg-BG').replace(/\.$/, '') : ''}.`; bar.style.width = '100%';
        if (startBtn) startBtn.disabled = false;
        if (sessionStorage.getItem('publishWatching')) { sessionStorage.removeItem('publishWatching'); toast('Сайтът е публикуван.'); setTimeout(() => location.reload(), 1200); }
      } else {
        stage.textContent = 'Неуспешно: ' + (r.job.error || 'неизвестна грешка') + ' Публичният сайт не е променен.'; bar.style.width = '0%';
        if (startBtn) startBtn.disabled = false;
        sessionStorage.removeItem('publishWatching');
      }
    } catch (err) { // кратко прекъсване не спира следенето; при изтекла сесия или отказ няма смисъл да се повтаря
      stage.textContent = err.message;
      if (!err.status || err.status >= 500) { stage.textContent += ' Нов опит след малко…'; timer = setTimeout(poll, 5000); }
    }
  };
  startBtn?.addEventListener('click', async () => {
    let scope = 'Да се сглоби и публикува ли новата версия на сайта?';
    try {
      const p = await api('/admin/api/publish/pending', { method: 'GET' });
      const t = (a) => a.slice(0, 5).map((x) => x.title).join(', ') + (a.length > 5 ? ` и още ${a.length - 5}` : '');
      const parts = [p.added.length && `нови: ${p.added.length} (${t(p.added)})`, p.restored.length && `възстановени: ${p.restored.length}`, p.updated.length && `обновени: ${p.updated.length} (${t(p.updated)})`, p.removed.length && `ще изчезнат от сайта: ${p.removed.length} (${t(p.removed)})`].filter(Boolean);
      scope = p.total ? `Ще се публикуват ВСИЧКИ чакащи промени (${p.total}) – ${parts.join('; ')}. Сайтът се сглобява цял. Ако нещо не успее, текущата версия остава.` : 'Няма чакащи промени. Да се сглоби ли сайтът въпреки това?';
    } catch { /* общият текст */ }
    if (!(await confirmDialog(scope, { ok: 'Публикувай' }))) return;
    try { await api('/admin/api/publish', { json: {} }); sessionStorage.setItem('publishWatching', '1'); box.hidden = false; poll(); }
    catch (err) { toast(err.message, true); }
  });
  poll();
}

// ---- v5: бързо търсене от всяка страница (Ctrl+K или бутона „Търсене…“): рецепти по заглавие (BG/EN), адрес, категория, кухня и страниците от менюто ----
(function commandPalette() {
  if (window.__cmdk) return; window.__cmdk = true;
  const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const pages = () => [...document.querySelectorAll('.side nav a')].map((a) => ({ href: a.getAttribute('href'), label: a.textContent.trim() }));
  let dlg = null;
  async function open() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'cmdk'; dlg.setAttribute('aria-label', 'Бързо търсене');
    dlg.innerHTML = '<input type="search" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" placeholder="Рецепта, страница… (Enter отваря, Esc затваря)" autocomplete="off"><ul id="cmdk-list" role="listbox" aria-label="Резултати"></ul><div class="cmdk-foot">↑↓ избор · Enter отваря · Esc затваря</div>';
    document.body.append(dlg); dlg.showModal();
    const inp = dlg.querySelector('input'), list = dlg.querySelector('ul');
    let sel = 0, seq = 0, timer;
    const links = () => [...list.querySelectorAll('a')];
    const mark = () => links().forEach((a, i) => { a.setAttribute('aria-selected', String(i === sel)); if (i === sel) { a.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', a.id); } });
    async function run() {
      const q = inp.value.trim(), my = ++seq;
      const pg = pages().filter((p) => !q || norm(p.label).includes(norm(q))).slice(0, q ? 6 : 8);
      let recipes = [], note = '';
      if (q.length >= 2) {
        try { recipes = (await api('/admin/api/media/recipes?q=' + encodeURIComponent(q), { method: 'GET' })).items.slice(0, 12); }
        catch (e) { note = e.status === 403 ? 'Търсенето на рецепти изисква право за преглед на медията.' : e.message; }
      }
      if (my !== seq) return;
      const st = { published: 'публикувана', draft: 'чернова', archived: 'архив' };
      let k = 0;
      list.innerHTML = (recipes.length ? '<li class="cmdk-sec" role="presentation">Рецепти</li>' + recipes.map((r) => `<li role="presentation"><a role="option" id="cmdk-${k++}" href="/admin/recipes/${encodeURIComponent(r.slug)}/edit">${r.cover ? `<img src="/admin/media/thumb/${encodeURIComponent(r.slug)}/${encodeURIComponent(r.cover)}" alt="" loading="lazy">` : '<span class="cmdk-ico" aria-hidden="true">🍽</span>'}<span><strong>${escH(r.title)}</strong><br><span class="muted small">${escH([r.category, r.cuisine, `${r.photos} снимки`, st[r.publication]].filter(Boolean).join(' · '))}</span></span></a></li>`).join('') : '')
        + (pg.length ? '<li class="cmdk-sec" role="presentation">Страници</li>' + pg.map((p) => `<li role="presentation"><a role="option" id="cmdk-${k++}" href="${escH(p.href)}"><span class="cmdk-ico" aria-hidden="true">→</span><span>${escH(p.label)}</span></a></li>`).join('') : '')
        + (note ? `<li class="cmdk-sec" role="presentation">${escH(note)}</li>` : '')
        + (!recipes.length && !pg.length ? `<li class="cmdk-sec" role="presentation">${q.length < 2 ? 'Напишете поне 2 букви.' : 'Няма намерени резултати.'}</li>` : '');
      sel = 0; mark();
    }
    inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 150); });
    inp.addEventListener('keydown', (e) => {
      const n = links().length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); sel = (sel + 1) % n; mark(); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); sel = (sel - 1 + n) % n; mark(); }
      else if (e.key === 'Enter' && n) { e.preventDefault(); location.href = links()[sel].getAttribute('href'); }
    });
    const close = () => { dlg?.close(); dlg?.remove(); dlg = null; };
    dlg.addEventListener('close', () => { dlg?.remove(); dlg = null; });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    run(); inp.focus();
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#cmdk-open')) open(); });
})();
