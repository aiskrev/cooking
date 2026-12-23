// Визуална галерия на рецептата (v5): големи карти, влачене от самата снимка, видими „Заглавна“ и „Изтрий“, групов избор
// (отметка, Shift за поредица, Ctrl/Cmd за отделни), лента с действия за избраните, местене/копиране в друга рецепта,
// автоматичен запис на подредбата (без бутон „Запази“), отмяна/връщане, свързани със сървъра, и преглед на цял екран.
// Файловете никога не се преименуват в рецептата – подредбата е в полето order на всяка снимка; идентичността е името на файла.
import { api, ApiError, toastAction, promptDialog } from '/admin/assets/admin.js';

const pad = (n) => String(n).padStart(2, '0');
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const enc = encodeURIComponent;
const LS = { size: 'acs-gal-size', fit: 'acs-gal-fit' };
const lsGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* без хранилище */ } };
const isTyping = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function mountGallery({ S, el, toast, confirmDialog, sortedFiles, renumber, redrawCards, thumbUrl, onCrop, onRotate }) {
  const info = new Map();                 // файл -> данни от сървъра (размери, оригинално име…)
  const sel = new Set();
  let anchor = null;                      // за избор с Shift
  let focusFile = null;
  let saved = sortedFiles();              // последният потвърден от сървъра ред
  const past = [], future = [];           // история: { type, ... } – всяка стъпка се отразява и на сървъра
  let revisions = [];

  const live = el('div', { class: 'sr-only', 'aria-live': 'polite', role: 'status' });
  const say = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
  const base = () => `/admin/api/recipes/${enc(S.slug)}`;
  const cardUrl = (f) => `/admin/media/card/${enc(S.slug)}/${enc(f)}?v=${S.v}`;
  const bigUrl = (f) => `/admin/media/photo/${enc(S.slug)}/${enc(f)}?v=${S.v}`;

  // ---------- Състояние на записа ----------
  const saveState = el('span', { class: 'gal-save', 'data-state': 'saved', role: 'status' }, 'Записано');
  const retryBtn = el('button', { type: 'button', class: 'btn small', hidden: true, onclick: () => flush() }, 'Опитай отново');
  const loginLink = el('a', { class: 'btn small ghost', href: '/admin/login', target: '_blank', rel: 'noopener' }, 'Вход (нов раздел)');
  function setSave(state, text) {
    if (state !== 'error') loginLink.remove();
    saveState.dataset.state = state;
    saveState.textContent = text ?? { saved: 'Записано', saving: 'Записване…', pending: 'Незапазени промени', error: 'Грешка при записването' }[state];
    retryBtn.hidden = state !== 'error';
  }

  // ---------- Помощни ----------
  const current = () => sortedFiles();
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const roleOf = (f) => ({ cover: S.d.cover === f || (!S.d.cover && current()[0] === f), hero: S.d.hero === f, social: S.d.social === f, steps: S.d.steps.flatMap((s, i) => (s.photo === f ? [i + 1] : [])) });
  const label = (f) => { const m = S.d.photos[f] || {}; return (m.alt && !m.alt.includes('(добавете описание)') ? m.alt : info.get(f)?.originalName || f); };
  // Последното състояние, което сървърът и този раздел споделят: по него се познава кое е променено тук и кое – на сървъра.
  const ROLES = ['cover', 'hero', 'social'], TEXTS = ['alt', 'caption', 'provenance'];
  const copy = (d) => structuredClone({ photos: d.photos ?? {}, steps: d.steps ?? [], carousel: d.carousel, cover: d.cover, hero: d.hero, social: d.social });
  const sameStep = (a, b) => !!a && !!b && (a.text || '') === (b.text || '') && (a.title || '') === (b.title || '');
  let shared = copy(S.server ?? S.d), stepAt = new WeakMap(); // стъпка от екрана → мястото ѝ в shared.steps
  S.d.steps.forEach((s, i) => { const k = sameStep(shared.steps[i], s) ? i : shared.steps.findIndex((x) => sameStep(x, s)); if (k >= 0) stepAt.set(s, k); });
  const away = new Map(), awayStep = new Map(); // незаписаното за снимки в кошчето – ако се върнат с „Отмени“
  /** Преди запис на цялата рецепта; върнатата функция се вика при успех. */
  function sent() { const d = copy(S.d), steps = [...S.d.steps]; return () => { shared = d; stepAt = new WeakMap(steps.map((s, i) => [s, i])); }; }
  /** Прилага данни, върнати от сървъра. Променено само тук (незаписано) остава; всичко друго идва от сървъра. */
  function adopt(r) {
    S.bump(r);
    if (r.files) S.files = r.files;
    if (r.data) {
      const srv = copy(r.data), mine = S.d.photos ?? {}, here = (f) => S.files.includes(f);
      for (const f of Object.keys(mine)) if (!srv.photos[f]) away.set(f, { m: mine[f], was: shared.photos[f] ?? {} });
      S.d.photos = structuredClone(srv.photos);
      for (const [f, m] of Object.entries(S.d.photos)) {
        const own = mine[f] ? { m: mine[f], was: shared.photos[f] ?? {} } : away.get(f); away.delete(f);
        if (own) for (const k of TEXTS) if ((own.m[k] ?? '') !== (own.was[k] ?? '') && (m[k] ?? '') !== (own.m[k] ?? '')) { m[k] = own.m[k]; if (!S.dirty) S.touch(); }
      }
      for (const k of ROLES) { // избор, който още не е записан, остава, освен ако точно това действие го е сменило
        const own = S.d[k] || '', was = shared[k] || '', now = srv[k] || '';
        const v = own !== was && now === was && (!own || here(own)) ? own : now;
        if (v) S.d[k] = v; else delete S.d[k];
      }
      if (JSON.stringify(S.d.carousel ?? []) === JSON.stringify(shared.carousel ?? [])) { if (srv.carousel) S.d.carousel = [...srv.carousel]; else delete S.d.carousel; }
      else S.d.carousel = (S.d.carousel ?? []).filter(here);
      const next = new WeakMap();
      for (const s of S.d.steps) { // снимката следва своята стъпка, а не номера ѝ
        const k = stepAt.get(s), was = shared.steps[k];
        if (was) {
          const at = sameStep(srv.steps[k], was) ? k : srv.steps.findIndex((x) => sameStep(x, was));
          if (at >= 0) { next.set(s, at); if ((s.photo || '') === (was.photo || '')) s.photo = srv.steps[at].photo || ''; }
        }
        if (s.photo && !here(s.photo)) { awayStep.set(s, s.photo); s.photo = ''; }
      }
      for (const s of S.d.steps) { // върнатата снимка отива само при стъпката, до която е стояла тук
        const back = awayStep.get(s); if (!back || !here(back)) continue;
        awayStep.delete(s); if (s.photo) continue;
        for (const o of S.d.steps) if (o !== s && o.photo === back) o.photo = '';
        s.photo = back; if ((srv.steps[next.get(s)]?.photo || '') !== back && !S.dirty) S.touch();
      }
      shared = srv; stepAt = next;
    }
    if (r.order) saved = r.order;
    for (const f of [...sel]) if (!S.files.includes(f)) sel.delete(f);
  }
  const redraw = () => { redrawCards?.(); S.redrawSteps?.(); draw(); };

  // ---------- Автоматичен запис на подредбата ----------
  let timer = null, inflight = null, queued = false;
  function schedule() { setSave('pending'); clearTimeout(timer); timer = setTimeout(flush, 450); }
  async function flush() {
    clearTimeout(timer);
    if (inflight) { queued = true; return inflight; }
    const order = current();
    if (same(order, saved)) { setSave('saved'); return; }
    setSave('saving');
    inflight = (async () => {
      try {
        const r = await api(`${base()}/photos/layout`, { method: 'PUT', json: { order, expectedMtime: S.mtime }, keepOn401: true });
        S.bump(r); saved = r.order;
        setSave(same(current(), saved) ? 'saved' : 'pending', same(current(), saved) ? `Записано ${new Date().toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' })}` : undefined);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409 && e.data?.conflict) await conflict();
        else if (e.status === 401) {
          setSave('error', 'Сесията е изтекла – подредбата не е записана. Влезте отново в нов раздел и натиснете „Опитай отново“.');
          if (!loginLink.isConnected) retryBtn.after(loginLink);
          say('Сесията е изтекла. Подредбата е запазена тук, докато влезете отново.');
        }
        else { setSave('error', e.status === 0 ? 'Подредбата не беше записана поради прекъсване на връзката.' : 'Грешка при записването: ' + e.message); say('Подредбата не беше записана. Опитайте отново.'); }
      } finally {
        inflight = null;
        if (queued) { queued = false; flush(); }
      }
    })();
    return inflight;
  }
  async function conflict(what = '') {
    setSave('error', 'Рецептата е променена от друго място');
    const ok = await confirmDialog('Рецептата е променена от друг раздел или потребител, откакто сте я отворили. Да се запише ли вашата подредба върху новата версия? (Снимките, добавени другаде, остават в края.) При „Отказ“ страницата се презарежда с новата версия.', { ok: 'Запиши моята подредба' });
    try {
      const m = await api(`${base()}/photos`, { method: 'GET' });
      const have = m.items.map((i) => i.file);
      if (!ok) { location.reload(); return; }
      const merged = current().filter((f) => have.includes(f)).concat(have.filter((f) => !current().includes(f)));
      S.files = have; S.mtime = m.mtime; renumber(merged); // S.docMtime остава старият: „Запази“ ще откаже, вместо да изтрие чуждите промени
      const r = await api(`${base()}/photos/layout`, { method: 'PUT', json: { order: merged, expectedMtime: m.mtime } });
      S.bump(r); saved = r.order; setSave('saved'); redraw();
      if (what) toast(`Подредбата е записана, но ${what} – опитайте отново.`, true);
    } catch (e2) { setSave('error', e2.message); }
  }
  window.addEventListener('beforeunload', (e) => { if (!same(current(), saved) || inflight) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Действия (всяко – с отмяна) ----------
  function setOrder(order, { record = true, msg = '' } = {}) {
    if (S.readonly) return; // само за преглед (клавиатура и влачене не променят реда)
    const before = current();
    if (same(order, before)) return;
    if (record) { past.push({ type: 'order', before, after: order }); future.length = 0; }
    renumber(order); redraw(); if (msg) say(msg); schedule();
  }
  function moveGroup(files, index, { record = true } = {}) {
    const cur = current();
    const group = cur.filter((f) => files.includes(f));
    const rest = cur.filter((f) => !files.includes(f));
    const at = Math.max(0, Math.min(rest.length, index));
    setOrder([...rest.slice(0, at), ...group, ...rest.slice(at)], { record, msg: group.length > 1 ? `${group.length} снимки са преместени на позиция ${at + 1}.` : `Снимка ${cur.indexOf(group[0]) + 1} е преместена на позиция ${at + 1}.` });
    focusFile = group[0]; refocus();
  }
  const refocus = () => setTimeout(() => grid.querySelector(`[data-file="${CSS.escape(focusFile ?? '')}"]`)?.focus(), 0);

  async function setRoles(roles, { record = true } = {}) {
    const before = { cover: S.d.cover ?? current()[0] ?? null, hero: S.d.hero ?? '', social: S.d.social ?? '' };
    await flush();
    try {
      const r = await api(`${base()}/photos/roles`, { json: { ...roles, expectedMtime: S.mtime } });
      for (const k of Object.keys(roles)) { if (shared[k]) S.d[k] = shared[k]; else delete S.d[k]; } // изричното натискане замества незаписания избор
      adopt(r);
      if (record) { past.push({ type: 'roles', before: Object.fromEntries(Object.keys(roles).map((k) => [k, before[k]])), after: roles }); future.length = 0; }
      redraw(); return true;
    } catch (e) { if (e.data?.conflict) await conflict('ролята не е сменена'); else toast(e.message, true); return false; }
  }
  async function makeCover(f) {
    if (S.d.cover === f) return;
    if (await setRoles({ cover: f })) { toastAction(`Снимка ${current().indexOf(f) + 1} е заглавна.`, { onAction: undo }); say('Заглавната снимка е сменена.'); }
  }

  /** Изтриване (в кошчето). Обикновена снимка – без въпрос, с „Отмени“; заглавна, свързана със стъпка или група – с ясно потвърждение. */
  async function trash(files) {
    if (S.readonly) return;
    files = current().filter((f) => files.includes(f));
    if (!files.length) return;
    const roles = files.map(roleOf);
    const isCover = files.some((f, i) => roles[i].cover && S.d.cover === f);
    const stepLinks = roles.flatMap((r) => r.steps);
    const isHero = !!S.d.hero && files.includes(S.d.hero), isSocial = !!S.d.social && files.includes(S.d.social);
    const special = isCover || isHero || isSocial || stepLinks.length;
    if (files.length > 1 || special) {
      const one = files.length === 1;
      const parts = [`Да се преместят ли ${one ? 'снимката' : files.length + ' снимки'} от тази рецепта в кошчето?`];
      if (isCover) { const rest = current().filter((f) => !files.includes(f)); parts.push(rest.length ? `${one ? 'Това е' : 'Сред тях е'} заглавната снимка – новата заглавна ще бъде снимка „${pad(current().indexOf(rest[0]) + 1)}“ (може да я смените).` : `${one ? 'Това е' : 'Сред тях е'} заглавната снимка, а други снимки не остават – рецептата ще е без снимка.${S.d.publication === 'published' ? ' Внимание: публикувана рецепта без снимка спира публикуването на целия сайт (проверката изисква снимка), докато не добавите нова или не върнете тази.' : ''}`); }
      if (isHero) parts.push(`${one ? 'Снимката е' : 'Сред тях е'} „Герой“ (голямата снимка горе на страницата) – след изтриването там ще се показва заглавната.`);
      if (isSocial) parts.push(`${one ? 'Снимката е' : 'Сред тях е'} социалната снимка (при споделяне) – след изтриването ще се ползва заглавната.`);
      if (stepLinks.length) parts.push(`Свързани стъпки: ${[...new Set(stepLinks)].join(', ')} – ще останат без снимка.`);
      parts.push(one ? 'Снимката може да се върне с „Отмени“ или от кошчето.' : 'Снимките могат да се върнат с „Отмени“ или от кошчето.');
      if (!(await confirmDialog(parts.join(' '), { ok: files.length > 1 ? `Изтрий ${files.length} снимки` : 'Изтрий снимката', danger: true }))) return false; // отказ – изборът остава
    }
    await flush();
    try {
      const r = await api(`${base()}/photos/trash`, { json: { files, expectedMtime: S.mtime } });
      adopt(r);
      past.push({ type: 'trash', files, names: r.trashed.map((t) => t.name) }); future.length = 0;
      redraw();
      const msg = files.length === 1 ? 'Снимката е преместена в кошчето.' : `${files.length} снимки са преместени в кошчето.`;
      say(msg + (r.coverChanged ? ' Заглавната е сменена.' : ''));
      toastAction(msg + (r.coverChanged ? ` Нова заглавна: снимка ${current().indexOf(r.coverChanged) + 1}.` : ''), { onAction: undo });
      return true;
    } catch (e) { if (e.data?.conflict) await conflict('снимките не са изтрити'); else toast(e.message, true); return false; }
  }

  async function undo() {
    const h = past.pop(); if (!h) return;
    try {
      if (h.type === 'order') { renumber(h.before); redraw(); schedule(); say('Подредбата е върната.'); }
      else if (h.type === 'roles') { if (!(await setRoles(h.before, { record: false }))) { past.push(h); draw(); return; } say('Ролята е върната.'); }
      else if (h.type === 'trash') {
        await flush();
        const r = await api(`${base()}/photos/untrash`, { json: { names: h.names } });
        adopt(r); redraw(); say(h.files.length === 1 ? 'Снимката е върната.' : `${h.files.length} снимки са върнати.`); toast(h.files.length === 1 ? 'Снимката е върната на мястото си.' : 'Снимките са върнати на местата си.');
      }
      future.push(h);
    } catch (e) { past.push(h); toast('Отмяната не успя: ' + e.message, true); }
    draw();
  }
  async function redo() {
    const h = future.pop(); if (!h) return;
    try {
      if (h.type === 'order') { renumber(h.after); redraw(); schedule(); say('Подредбата е приложена отново.'); }
      else if (h.type === 'roles') { if (!(await setRoles(h.after, { record: false }))) { future.push(h); draw(); return; } }
      else if (h.type === 'trash') {
        await flush();
        const r = await api(`${base()}/photos/trash`, { json: { files: h.files, expectedMtime: S.mtime } });
        adopt(r); h.names = r.trashed.map((t) => t.name); redraw(); say('Изтриването е повторено.');
      }
      past.push(h);
    } catch (e) { future.push(h); toast('Действието не можа да се повтори: ' + e.message, true); }
    draw();
  }

  // ---------- Местене / копиране в друга рецепта ----------
  async function transfer(files, mode) {
    files = current().filter((f) => files.includes(f));
    if (!files.length) return;
    const dest = await pickRecipe(files, mode);
    if (!dest) return;
    await flush();
    try {
      const r = await api(`${base()}/photos/transfer`, { json: { files, to: dest.slug, mode: dest.mode, position: dest.position, expectedMtime: S.mtime } });
      if (r.mode === 'move') adopt(r.source);
      sel.clear(); redraw();
      const n = files.length === 1 ? 'Снимката е' : `${files.length} снимки са`;
      const msg = `${n} ${r.mode === 'move' ? 'преместена' : 'копирана'}${files.length > 1 ? 'и' : ''} в „${dest.title}“ (от позиция ${r.position}).` + (r.coverChanged ? ' Заглавната тук е сменена.' : '');
      say(msg);
      toastAction(msg, { label: 'Отвори рецептата', onAction: () => { location.href = `/admin/recipes/${enc(dest.slug)}/edit#photos`; } });
    } catch (e) { if (e.data?.conflict) await conflict('снимките не са преместени или копирани'); else toast(e.message, true); }
  }

  function pickRecipe(files, mode0) {
    return new Promise((resolve) => {
      const d = el('dialog', { class: 'picker', 'aria-labelledby': 'pk-h' });
      let mode = mode0, chosen = null, timerQ;
      const q = el('input', { type: 'search', id: 'pk-q', placeholder: 'Търсете по име на рецепта (български или английски), категория, кухня…', autocomplete: 'off' });
      const list = el('ul', { class: 'pk-list', role: 'listbox', 'aria-label': 'Рецепти' });
      const posSel = el('select', { 'aria-label': 'Къде да се добавят' }, el('option', { value: 'end' }, 'Добави в края'), el('option', { value: 'start' }, 'Добави в началото'), el('option', { value: 'at' }, 'Избери позиция'));
      const posNum = el('input', { type: 'number', min: '1', value: '1', 'aria-label': 'Позиция', hidden: true, style: 'width:6rem' });
      posSel.addEventListener('change', () => { posNum.hidden = posSel.value !== 'at'; });
      const mMove = el('input', { type: 'radio', name: 'pk-mode', value: 'move', checked: mode === 'move' });
      const mCopy = el('input', { type: 'radio', name: 'pk-mode', value: 'copy', checked: mode === 'copy' });
      const summary = el('p', { class: 'muted small', 'aria-live': 'polite' });
      const go = el('button', { type: 'button', class: 'btn', disabled: true }, '…');
      const paint = () => {
        mode = mMove.checked ? 'move' : 'copy';
        const n = files.length === 1 ? 'снимката' : `${files.length} снимки`;
        go.textContent = mode === 'move' ? `Премести ${n}` : `Копирай ${n}`;
        go.disabled = !chosen;
        summary.textContent = chosen ? (mode === 'move' ? `${files.length === 1 ? 'Снимката ще бъде премахната' : 'Снимките ще бъдат премахнати'} от тази рецепта и добавени в „${chosen.title}“.` : `${files.length === 1 ? 'Снимката остава' : 'Снимките остават'} тук и ${files.length === 1 ? 'се добавя' : 'се добавят'} и в „${chosen.title}“.`) : 'Изберете рецепта.';
      };
      [mMove, mCopy].forEach((x) => x.addEventListener('change', paint));
      async function search() {
        try {
          const r = await api(`/admin/api/media/recipes?exclude=${enc(S.slug)}&q=${enc(q.value)}`, { method: 'GET' });
          list.replaceChildren(...r.items.map((it) => {
            const li = el('li', { role: 'option', tabindex: '0', 'aria-selected': chosen?.slug === it.slug ? 'true' : 'false', class: 'pk-item' },
              it.cover ? el('img', { src: `/admin/media/thumb/${enc(it.slug)}/${enc(it.cover)}`, alt: '', loading: 'lazy' }) : el('span', { class: 'pk-noimg', 'aria-hidden': 'true' }),
              el('span', {}, el('strong', {}, it.title), el('br'), el('span', { class: 'muted small' }, [it.category, it.cuisine, `${it.photos} снимки`, { published: 'публикувана', draft: 'чернова', archived: 'архив' }[it.publication]].filter(Boolean).join(' · '))));
            const pick = () => { chosen = it; posNum.max = String(it.photos + 1); list.querySelectorAll('.pk-item').forEach((x) => x.setAttribute('aria-selected', 'false')); li.setAttribute('aria-selected', 'true'); paint(); };
            li.addEventListener('click', pick); li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
            return li;
          }));
          if (!r.items.length) list.append(el('li', { class: 'muted' }, 'Няма намерени рецепти.'));
        } catch (e) { list.replaceChildren(el('li', { class: 'muted' }, e.message)); }
      }
      q.addEventListener('input', () => { clearTimeout(timerQ); timerQ = setTimeout(search, 180); });
      const close = (v) => { d.close(); d.remove(); resolve(v); };
      go.addEventListener('click', () => {
        const position = posSel.value === 'start' ? 1 : posSel.value === 'at' ? Math.max(1, parseInt(posNum.value, 10) || 1) : null;
        close({ slug: chosen.slug, title: chosen.title, mode, position });
      });
      d.addEventListener('cancel', (e) => { e.preventDefault(); close(null); });
      d.append(el('h3', { id: 'pk-h' }, `${files.length === 1 ? 'Снимката' : files.length + ' снимки'} – в друга рецепта`),
        el('div', { class: 'btn-row' }, el('label', { class: 'check' }, mMove, 'Премести'), el('label', { class: 'check' }, mCopy, 'Копирай')),
        el('div', { class: 'field' }, el('label', { for: 'pk-q' }, 'Рецепта'), q), list,
        el('div', { class: 'btn-row' }, posSel, posNum), summary,
        el('div', { class: 'btn-row' }, go, el('button', { type: 'button', class: 'btn ghost', onclick: () => close(null) }, 'Отказ')));
      document.body.append(d); d.showModal(); paint(); search(); setTimeout(() => q.focus(), 0);
    });
  }

  // ---------- Преглед на цял екран ----------
  function viewer(start) {
    let i = Math.max(0, current().indexOf(start)), zoom = 1;
    const img = el('img', { alt: '' });
    const pos = el('span', { class: 'vw-pos', 'aria-live': 'polite' });
    const cap = el('span', { class: 'vw-cap' });
    const stage = el('div', { class: 'vw-stage' }, img);
    const d = el('dialog', { class: 'viewer', 'aria-label': 'Преглед на снимките' });
    const show = () => {
      const list = current(); if (!list.length) { close(); return; }
      i = (i + list.length) % list.length; const f = list[i];
      img.src = bigUrl(f); img.alt = label(f); zoom = 1; img.style.transform = '';
      pos.textContent = `Снимка ${i + 1} от ${list.length}`;
      const r = roleOf(f);
      cap.textContent = [r.cover ? '★ Заглавна' : '', r.hero ? 'Герой' : '', r.social ? 'Социална' : '', r.steps.length ? `Стъпка ${r.steps.join(', ')}` : '', label(f)].filter(Boolean).join(' · ');
      bCover.disabled = r.cover && S.d.cover === f;
    };
    const z = (k) => { zoom = k === 0 ? 1 : Math.min(4, Math.max(1, zoom * k)); img.style.transform = zoom === 1 ? '' : `scale(${zoom})`; stage.classList.toggle('zoomed', zoom > 1); };
    const close = () => { d.close(); d.remove(); focusFile = current()[i] ?? focusFile; refocus(); };
    const B = (txt, fn, attrs = {}) => el('button', { type: 'button', class: 'btn small ghost', onclick: fn, ...attrs }, txt);
    const bCover = B('★ Направи заглавна', async () => { await makeCover(current()[i]); show(); });
    d.append(
      el('div', { class: 'vw-top' }, pos, el('div', { class: 'btn-row' }, B('−', () => z(1 / 1.5), { 'aria-label': 'Намали' }), B('По екрана', () => z(0)), B('+', () => z(1.5), { 'aria-label': 'Увеличи' }), B('✕ Затвори', close, { 'aria-label': 'Затвори (Esc)' }))),
      el('div', { class: 'vw-body' }, B('‹', () => { i--; show(); }, { class: 'vw-nav', 'aria-label': 'Предишна снимка' }), stage, B('›', () => { i++; show(); }, { class: 'vw-nav', 'aria-label': 'Следваща снимка' })),
      el('div', { class: 'vw-bottom' }, cap, S.readonly ? null : el('div', { class: 'btn-row' }, bCover,
        B('Премести…', async () => { const p = await promptDialog(`Нова позиция (1–${current().length}):`, String(i + 1), { ok: 'Премести', label: 'Позиция', type: 'number' }); const n = parseInt(p, 10); if (n >= 1) { const f = current()[i]; moveGroup([f], n - 1); i = current().indexOf(f); show(); } }),
        onRotate ? B('⟲', async () => { await onRotate(current()[i], -90); S.v = Date.now(); show(); }, { 'aria-label': 'Завърти наляво', title: 'Завърти наляво' }) : null,
        onRotate ? B('⟳ Завърти', async () => { await onRotate(current()[i], 90); S.v = Date.now(); show(); }, { 'aria-label': 'Завърти надясно', title: 'Завърти надясно' }) : null,
        B('Друга рецепта…', () => { const f = current()[i]; close(); transfer([f], 'move'); }),
        onCrop ? B('Изрежи', () => { const f = current()[i]; close(); onCrop(f); }) : null,
        B('Замени', () => { const f = current()[i]; close(); replacePhoto(f); }),
        B('🗑 Изтрий', async () => { const f = current()[i]; await trash([f]); show(); }, { class: 'btn small danger' }))));
    d.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); i--; show(); } else if (e.key === 'ArrowRight') { e.preventDefault(); i++; show(); }
      else if (e.key === '+' || e.key === '=') z(1.5); else if (e.key === '-') z(1 / 1.5); else if (e.key === '0') z(0);
    });
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    stage.addEventListener('dblclick', () => z(zoom > 1 ? 0 : 2));
    document.body.append(d); d.showModal(); show();
  }

  // ---------- Замяна ----------
  function replacePhoto(file) {
    const inp = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif', hidden: true });
    inp.onchange = async () => {
      const fl = inp.files?.[0]; if (!fl) return;
      const ok = await new Promise((res) => {
        const d = el('dialog', { 'aria-label': 'Замяна на снимка' });
        const done = (v) => { d.close(); d.remove(); res(v); };
        d.append(el('h3', {}, 'Замяна на снимката'), el('div', { class: 'replace-cmp' }, el('figure', {}, el('img', { src: cardUrl(file), alt: '' }), el('figcaption', {}, 'Сега')), el('figure', {}, el('img', { src: URL.createObjectURL(fl), alt: '' }), el('figcaption', {}, 'Нова'))),
          el('p', { class: 'muted small' }, 'Запазват се: мястото в галерията, заглавната и другите роли, стъпката, описанието и подписът. Старата снимка отива в кошчето.'),
          el('div', { class: 'btn-row' }, el('button', { type: 'button', class: 'btn', onclick: () => done(true) }, 'Замени'), el('button', { type: 'button', class: 'btn ghost', onclick: () => done(false) }, 'Отказ')));
        d.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
        document.body.append(d); d.showModal();
      });
      if (!ok) return;
      const fd = new FormData(); fd.append('file', fl);
      try {
        const r = await api(`${base()}/media/${enc(file)}/replace`, { form: fd });
        S.bump(r); S.v = Date.now(); delete S.rot?.[file]; delete S.crops?.[file]; redraw(); // новият файл започва без завъртане и изрязване
        toast(r.needsAltReview ? 'Снимката е заменена. Кадърът е съществено различен – проверете описанието.' : 'Снимката е заменена. Мястото, ролите и описанието са запазени.');
      } catch (e) { toast(e.message, true); }
    };
    document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
  }

  // ---------- Меню „Още“ ----------
  function moreMenu(f, anchorBtn) {
    document.querySelector('.gal-menu')?.remove();
    const i = current().indexOf(f), n = current().length;
    const cols = colsNow();
    const items = [
      ['⇤ Премести в началото', () => moveGroup([f], 0), i === 0],
      ['← Премести наляво', () => moveGroup([f], i - 1), i === 0],
      ['→ Премести надясно', () => moveGroup([f], i + 1), i === n - 1],
      ['↑ Премести нагоре (ред по-горе)', () => moveGroup([f], Math.max(0, i - cols)), i < cols || cols < 2],
      ['↓ Премести надолу (ред по-долу)', () => moveGroup([f], Math.min(n - 1, i + cols)), i + cols > n - 1 || cols < 2],
      ['⇥ Премести в края', () => moveGroup([f], n - 1), i === n - 1],
      ['Премести на позиция…', async () => { const p = await promptDialog(`Нова позиция (1–${n}):`, String(i + 1), { ok: 'Премести', label: 'Позиция', type: 'number' }); const k = parseInt(p, 10); if (k >= 1 && k <= n) moveGroup([f], k - 1); else if (p != null) toast(`Въведете число от 1 до ${n}.`, true); }],
      null,
      ['Прегледай на цял екран', () => viewer(f)],
      [S.d.hero === f ? 'Махни „Герой“ (ще е заглавната)' : 'Покажи като герой (горе на страницата)', () => setRoles({ hero: S.d.hero === f ? '' : f })],
      [S.d.social === f ? 'Махни „Социална“ (ще е заглавната)' : 'Направи социална снимка (споделяне)', () => setRoles({ social: S.d.social === f ? '' : f })],
      null,
      ['Премести в друга рецепта…', () => transfer([f], 'move')],
      ['Копирай в друга рецепта…', () => transfer([f], 'copy')],
      ['Замени снимката…', () => replacePhoto(f)],
      onRotate ? ['⟳ Завърти надясно (90°)', async () => { await onRotate(f, 90); S.v = Date.now(); draw(); }] : null,
      onRotate ? ['⟲ Завърти наляво (90°)', async () => { await onRotate(f, -90); S.v = Date.now(); draw(); }] : null,
      onCrop ? ['Изрежи…', () => onCrop(f)] : null,
    ];
    const menu = el('div', { class: 'gal-menu', role: 'menu', 'aria-label': `Действия за снимка ${i + 1}` });
    for (const it of items) {
      if (!it) { menu.append(el('hr')); continue; }
      const [txt, fn, disabled] = it;
      menu.append(el('button', { type: 'button', role: 'menuitem', disabled: !!disabled, onclick: () => { menu.remove(); fn(); } }, txt));
    }
    document.body.append(menu);
    const r = anchorBtn.getBoundingClientRect();
    menu.style.top = `${Math.min(window.innerHeight - menu.offsetHeight - 8, r.bottom + 4) + window.scrollY}px`;
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, r.right - menu.offsetWidth)) + window.scrollX}px`;
    menu.querySelector('button:not([disabled])')?.focus();
    const off = (e) => { if (!menu.contains(e.target) && e.target !== anchorBtn) { menu.remove(); document.removeEventListener('pointerdown', off, true); } };
    document.addEventListener('pointerdown', off, true);
    menu.addEventListener('keydown', (e) => {
      const bs = [...menu.querySelectorAll('button:not([disabled])')]; const k = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') { menu.remove(); anchorBtn.focus(); } else if (e.key === 'ArrowDown') { e.preventDefault(); bs[(k + 1) % bs.length]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(k - 1 + bs.length) % bs.length]?.focus(); }
    });
  }

  // ---------- Избор ----------
  function toggle(f, how = 'toggle') {
    const order = current();
    if (how === 'range' && anchor && order.includes(anchor)) {
      const [a, z] = [order.indexOf(anchor), order.indexOf(f)].sort((x, y) => x - y);
      order.slice(a, z + 1).forEach((x) => sel.add(x));
    } else if (sel.has(f)) sel.delete(f); else sel.add(f);
    anchor = f; drawSelection(); say(sel.size ? `Избрани: ${sel.size} ${sel.size === 1 ? 'снимка' : 'снимки'}.` : 'Изборът е изчистен.');
  }

  // ---------- Изобразяване ----------
  const size = el('select', { 'aria-label': 'Размер на снимките' }, el('option', { value: 's' }, 'Малки'), el('option', { value: 'm' }, 'Средни'), el('option', { value: 'l' }, 'Големи'));
  const fit = el('select', { 'aria-label': 'Изрязване на миниатюрите' }, el('option', { value: 'contain' }, 'Цял кадър'), el('option', { value: 'cover' }, 'Запълни квадрата'));
  const bUndo = el('button', { type: 'button', class: 'btn small ghost', onclick: () => undo(), title: 'Ctrl+Z' }, '↶ Отмени');
  const bRedo = el('button', { type: 'button', class: 'btn small ghost', onclick: () => redo(), title: 'Ctrl+Shift+Z' }, '↷ Върни');
  const bAll = el('button', { type: 'button', class: 'btn small ghost', onclick: () => { current().forEach((f) => sel.add(f)); drawSelection(); say(`Избрани са всички ${sel.size} снимки.`); } }, 'Избери всички');
  const count = el('strong', { class: 'gal-count' });
  const revSel = el('select', { 'aria-label': 'Върни подредба от историята' });
  const bRev = el('button', { type: 'button', class: 'btn small ghost', onclick: () => restoreRevision() }, 'Върни');
  const top = el('div', { class: 'gal-top', role: 'toolbar', 'aria-label': 'Галерия' },
    el('div', { class: 'btn-row' }, count, saveState, retryBtn, bUndo, bRedo),
    el('div', { class: 'btn-row' }, bAll, el('label', { class: 'check small' }, 'Размер ', size), el('label', { class: 'check small' }, 'Миниатюри ', fit)));
  const selCount = el('strong', {});
  const selBar = el('div', { class: 'gal-selbar', role: 'toolbar', 'aria-label': 'Действия с избраните снимки', hidden: true },
    selCount,
    el('button', { type: 'button', class: 'btn small secondary', onclick: () => moveGroup([...sel], 0) }, '⇤ В началото'),
    el('button', { type: 'button', class: 'btn small secondary', onclick: () => moveGroup([...sel], current().length) }, 'В края ⇥'),
    el('button', { type: 'button', class: 'btn small secondary', onclick: async () => { const n = current().length; const p = await promptDialog(`От позиция (1–${n - sel.size + 1}):`, '1', { ok: 'Премести', label: 'Позиция', type: 'number' }); const k = parseInt(p, 10); if (k >= 1) moveGroup([...sel], k - 1); } }, 'На позиция…'),
    el('button', { type: 'button', class: 'btn small secondary', onclick: () => transfer([...sel], 'move') }, 'Премести в друга рецепта'),
    el('button', { type: 'button', class: 'btn small secondary', onclick: () => transfer([...sel], 'copy') }, 'Копирай в друга рецепта'),
    el('button', { type: 'button', class: 'btn small danger', onclick: () => trash([...sel]).then((ok) => { if (ok) { sel.clear(); drawSelection(); } }) }, '🗑 Изтрий избраните'),
    el('button', { type: 'button', class: 'btn small ghost', onclick: () => { sel.clear(); drawSelection(); say('Изборът е изчистен.'); } }, 'Премахни избора'));
  const grid = el('ol', { class: 'vgal', 'aria-label': 'Снимки на рецептата. Интервал избира, Alt и стрелка премества, Delete изтрива, Enter отваря.' });
  const root = el('div', { class: 'gal-wrap' },
    el('p', { class: 'muted small' }, 'Хванете снимката и я пуснете на новото място – подредбата се записва сама. Заглавната (★) не зависи от реда. Изтритите снимки отиват в кошчето и могат да се върнат.'),
    top, selBar, grid, live,
    el('details', { class: 'gal-history' }, el('summary', {}, 'По-стара подредба от историята'), el('div', { class: 'btn-row' }, revSel, bRev)));

  size.value = lsGet(LS.size, 'm'); fit.value = lsGet(LS.fit, 'contain');
  const applyView = () => { grid.dataset.size = size.value; grid.dataset.fit = fit.value; lsSet(LS.size, size.value); lsSet(LS.fit, fit.value); };
  size.addEventListener('change', applyView); fit.addEventListener('change', applyView); applyView();

  function drawSelection() {
    grid.querySelectorAll('.vcard').forEach((li) => { const on = sel.has(li.dataset.file); li.classList.toggle('sel', on); if (li.dataset.label) li.setAttribute('aria-label', li.dataset.label.replace(/:/, on ? ', избрана:' : ':')); const c = li.querySelector('.vsel'); if (c) c.checked = on; });
    selBar.hidden = !sel.size;
    selCount.textContent = `Избрани: ${sel.size} ${sel.size === 1 ? 'снимка' : 'снимки'}`;
  }

  function draw() {
    const order = current();
    count.textContent = order.length === 1 ? '1 снимка' : `${order.length} снимки`;
    bUndo.disabled = !past.length; bRedo.disabled = !future.length;
    grid.replaceChildren();
    order.forEach((f, i) => {
      const r = roleOf(f); const inf = info.get(f); const m = S.d.photos[f] || {};
      const altOk = (m.alt || '').length >= 5 && !(m.alt || '').includes('(добавете описание)');
      const li = el('li', { class: 'vcard' + (sel.has(f) ? ' sel' : '') + (r.cover ? ' is-cover' : ''), tabindex: (focusFile ? focusFile === f : i === 0) ? '0' : '-1', 'data-file': f, 'data-label': `Снимка ${i + 1} от ${order.length}${r.cover ? ', заглавна' : ''}: ${label(f)}`, 'aria-label': `Снимка ${i + 1} от ${order.length}${r.cover ? ', заглавна' : ''}${sel.has(f) ? ', избрана' : ''}: ${label(f)}` });
      const chk = el('input', { type: 'checkbox', class: 'vsel', 'aria-label': `Избери снимка ${i + 1}`, checked: sel.has(f) });
      chk.addEventListener('click', (e) => { e.stopPropagation(); toggle(f, e.shiftKey ? 'range' : 'toggle'); });
      const fig = el('div', { class: 'vimg', title: 'Хванете и преместете • Щракнете за преглед' },
        el('img', { src: cardUrl(f), alt: label(f), loading: 'lazy', draggable: 'false', decoding: 'async' }));
      const badges = el('div', { class: 'vbadges' },
        r.cover ? el('span', { class: 'badge ok' }, '★ Заглавна') : null,
        r.hero ? el('span', { class: 'badge info' }, 'Герой') : null,
        r.social ? el('span', { class: 'badge info' }, 'Социална') : null,
        r.steps.length ? el('span', { class: 'badge info' }, `Стъпка ${r.steps.join(', ')}`) : null,
        altOk ? null : el('button', { type: 'button', class: 'badge warn vbadge-btn', title: 'Добавете описание (alt)', 'aria-label': `Снимка ${i + 1} е без описание – добавете го`, onclick: (e) => { e.stopPropagation(); S.editPhotoMeta?.(f); } }, 'Без описание ✎'));
      // икона + надпис; в тясна карта (телефон, малки миниатюри) надписът се скрива, а името остава в aria-label и title
      const act = (icon, txt, fn, attrs = {}) => el('button', { type: 'button', class: 'vbtn', title: txt, onclick: (e) => { e.stopPropagation(); fn(e); }, ...attrs }, el('span', { class: 'vi', 'aria-hidden': 'true' }, icon), el('span', { class: 'vl' }, txt));
      li.append(
        el('div', { class: 'vtop' }, chk, el('span', { class: 'vnum', 'aria-hidden': 'true' }, pad(i + 1)),
          el('button', { type: 'button', class: 'vhandle', 'aria-label': `Премести снимка ${i + 1} (влачете или ползвайте менюто „Още“)`, title: 'Влачете за преместване' }, '⠿')),
        fig, badges,
        el('div', { class: 'vmeta muted small' }, [inf?.width ? `${inf.width}×${inf.height}` : null, inf?.bytes ? fmtSize(inf.bytes) : null].filter(Boolean).join(' · ') || ' '),
        el('div', { class: 'vacts' },
          act(r.cover && S.d.cover === f ? '★' : '☆', 'Заглавна', () => makeCover(f), { 'aria-label': r.cover && S.d.cover === f ? `Заглавна: снимка ${i + 1}` : `Направи снимка ${i + 1} заглавна`, 'aria-pressed': String(!!(r.cover && S.d.cover === f)) }),
          act('🗑', 'Изтрий', () => trash([f]), { class: 'vbtn danger', 'aria-label': `Изтрий снимка ${i + 1} (в кошчето, може да се върне)` }),
          act('⋯', 'Още', (e) => moreMenu(f, e.currentTarget), { 'aria-haspopup': 'menu', 'aria-label': `Още действия за снимка ${i + 1}` })));
      grid.append(li);
    });
    if (!order.length) grid.append(el('li', { class: 'empty' }, 'Още няма снимки. Качете ги от полето по-горе.'));
    drawSelection();
    if (!timer && !inflight && same(order, saved) && saveState.dataset.state !== 'error') setSave('saved', saveState.textContent.startsWith('Записано') ? saveState.textContent : 'Записано');
  }

  // ---------- Клавиатура ----------
  /** Колко карти има на ред в момента (по действителното разположение, не по изчисление на ширината). */
  function colsNow() {
    const cs = grid.querySelectorAll('.vcard'); if (!cs.length) return 1;
    const top = cs[0].offsetTop; let k = 0; while (k < cs.length && cs[k].offsetTop === top) k++;
    return Math.max(1, k);
  }
  grid.addEventListener('keydown', (e) => {
    const li = e.target.closest('.vcard'); if (!li || e.target !== li) return;
    const f = li.dataset.file; const order = current(); const i = order.indexOf(f);
    const cols = colsNow();
    const dir = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    const focusAt = (k) => { const t = grid.children[Math.max(0, Math.min(order.length - 1, k))]; if (t) { grid.querySelectorAll('.vcard').forEach((x) => (x.tabIndex = -1)); t.tabIndex = 0; t.focus(); focusFile = t.dataset.file; } };
    if (e.altKey && (dir || e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      const files = sel.has(f) && sel.size > 1 ? order.filter((x) => sel.has(x)) : [f];
      const idx = e.key === 'Home' ? 0 : e.key === 'End' ? order.length : Math.max(0, order.indexOf(files[0]) + dir);
      moveGroup(files, idx); focusFile = f; refocus();
    } else if (dir) { e.preventDefault(); focusAt(i + dir); }
    else if (e.key === 'Home') { e.preventDefault(); focusAt(0); } else if (e.key === 'End') { e.preventDefault(); focusAt(order.length - 1); }
    else if (e.key === ' ') { e.preventDefault(); toggle(f, e.shiftKey ? 'range' : 'toggle'); }
    else if (e.key === 'Enter') { e.preventDefault(); viewer(f); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); trash(sel.has(f) ? [...sel] : [f]); }
  });
  grid.addEventListener('focusin', (e) => { const li = e.target.closest?.('.vcard'); if (li) focusFile = li.dataset.file; });
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || isTyping(e.target) || document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase();
    if (!root.isConnected || !(root.contains(document.activeElement) || document.activeElement === document.body)) return;
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
  });

  // ---------- Влачене (мишка: от снимката, от празно място в картата или от дръжката ⠿; докосване: от дръжката или след задържане) ----------
  let drag = null;
  // маркерът е тънка лента в абсолютна позиция – не заема клетка в мрежата, затова картите не се разместват под показалеца
  const marker = el('li', { class: 'vmarker', 'aria-hidden': 'true' });
  let ghost = null;
  // само за преглед: без влачене и промени, но снимката се отваря на цял екран
  grid.addEventListener('click', (e) => {
    const li = S.readonly && e.target.closest('.vimg') && e.target.closest('.vcard');
    if (li) viewer(li.dataset.file);
  });
  grid.addEventListener('pointerdown', (e) => {
    const li = e.target.closest('.vcard'); if (!li) return;
    if (S.readonly) return;
    if (e.target.closest('button:not(.vhandle), input, a, select, textarea, label')) return; // бутоните и отметката не започват влачене
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const onHandle = !!e.target.closest('.vhandle'); const onImg = !!e.target.closest('.vimg');
    if (e.pointerType !== 'mouse' && !onHandle && !onImg) return;                // докосване на текста в картата = превъртане на страницата
    const f = li.dataset.file;
    drag = { pending: true, f, li, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== 'mouse', onHandle, onImg, mod: e.ctrlKey || e.metaKey, shift: e.shiftKey, t0: Date.now() };
    if (onHandle || (!onImg && !drag.touch)) e.preventDefault();                 // без маркиране на текст при влачене от картата
    if (drag.touch && !onHandle) drag.hold = setTimeout(() => { if (drag?.pending) { drag.armed = true; li.classList.add('armed'); navigator.vibrate?.(15); } }, 380);
  });
  function begin() {
    const { f, li } = drag;
    const files = sel.has(f) && sel.size > 1 ? current().filter((x) => sel.has(x)) : [f];
    drag = { ...drag, pending: false, files, target: null };
    try { li.setPointerCapture(drag.id); } catch { /* синтетичен показалец */ }
    files.forEach((x) => grid.querySelector(`[data-file="${CSS.escape(x)}"]`)?.classList.add('dragging'));
    document.body.classList.add('gal-dragging');
    ghost = el('div', { class: 'vghost', 'aria-hidden': 'true' }, el('img', { src: cardUrl(f), alt: '' }), files.length > 1 ? el('span', {}, String(files.length)) : null);
    document.body.append(ghost);
  }
  grid.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.pending) {
      const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
      if (dist < 6) return;
      if (drag.touch && !drag.onHandle && !drag.armed) { clearTimeout(drag.hold); drag = null; return; } // обикновено превъртане на страницата
      clearTimeout(drag.hold); begin();
    }
    e.preventDefault();
    drag.cx = e.clientX; drag.cy = e.clientY;
    ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
    place();
    if (!drag.raf) drag.raf = requestAnimationFrame(edgeScroll);
  }, { passive: false });
  /** Мястото за пускане според показалеца (индекс сред неподвижните снимки) и видимият маркер. */
  function place() {
    const { cx, cy } = drag;
    // показалецът извън галерията (странично меню, заглавие, друга част от страницата) → няма място за пускане: пускането отказва
    // над галерията или в зоните за автоматично превъртане (горе/долу на екрана) пускането остава валидно (в началото/края)
    const g = grid.getBoundingClientRect(); const zone = Math.min(90, window.innerHeight / 6);
    if (cx < g.left - 24 || cx > g.right + 24 || (cy > g.bottom + 48 && cy < window.innerHeight - zone)) {
      drag.target = null; marker.remove(); ghost?.classList.add('out'); return;
    }
    ghost?.classList.remove('out');
    const items = [...grid.querySelectorAll('.vcard:not(.dragging)')];
    let target = items.length;
    for (let k = 0; k < items.length; k++) {
      const r = items[k].getBoundingClientRect();
      if ((cy >= r.top && cy <= r.bottom && cx < r.left + r.width / 2) || cy < r.top) { target = k; break; }
    }
    if (target === drag.target && marker.isConnected) return;
    drag.target = target;
    // лентата стои в процепа преди целевата карта (или след последната) – в координатите на галерията
    const ref = items[target] ?? items[items.length - 1]; if (!ref) { marker.remove(); return; }
    const r = ref.getBoundingClientRect(); const gap = parseFloat(getComputedStyle(grid).columnGap) || 14;
    const x = (items[target] ? r.left - gap / 2 : r.right + gap / 2) - g.left;
    Object.assign(marker.style, { left: `${x - 3}px`, top: `${r.top - g.top}px`, height: `${r.height}px` });
    if (!marker.isConnected) grid.append(marker);
  }
  /** Превъртане, докато показалецът стои до горния или долния край (без да се мърда). */
  function edgeScroll() {
    if (!drag || drag.pending) return;
    const y = drag.cy, h = window.innerHeight, zone = Math.min(90, h / 6);
    const dy = y < zone ? -Math.ceil((zone - y) / 3) : y > h - zone ? Math.ceil((y - h + zone) / 3) : 0;
    if (dy) { window.scrollBy(0, dy); place(); }
    drag.raf = requestAnimationFrame(edgeScroll);
  }
  const end = (cancel = false) => {
    if (!drag) return;
    clearTimeout(drag.hold); drag.li.classList.remove('armed'); cancelAnimationFrame(drag.raf);
    const d = drag; drag = null;
    if (d.pending) { // щракване без влачене
      if (cancel) return;
      if (d.mod) toggle(d.f);                                  // Ctrl/Cmd + щракване → добавя/маха от избора
      else if (d.shift) toggle(d.f, 'range');                  // Shift + щракване → поредица
      else if (d.armed) toggle(d.f);                           // задържане без местене на докосване → избор
      else if (d.onImg && Date.now() - d.t0 < 600) viewer(d.f); // снимка → преглед
      return;
    }
    marker.remove(); ghost?.remove(); ghost = null; document.body.classList.remove('gal-dragging');
    grid.querySelectorAll('.dragging').forEach((x) => x.classList.remove('dragging'));
    if (cancel || d.target == null) { say('Преместването е отказано.'); if (!cancel) toast('Пуснахте снимката извън галерията – редът не е променен.'); return; }
    // target е индекс сред неподвижните снимки – точно това очаква moveGroup
    moveGroup(d.files, d.target);
  };
  window.addEventListener('pointerup', () => end(false));   // и когато бутонът е пуснат извън галерията
  // докосване: след задържане (или от дръжката) пръстът мести снимката, а не превърта страницата – иначе браузърът
  // поема жеста (touch-action: pan-y) и прекъсва влаченето при преминаване към друг ред
  grid.addEventListener('touchmove', (e) => { if (drag && (drag.armed || drag.onHandle || !drag.pending)) e.preventDefault(); }, { passive: false });
  grid.addEventListener('pointercancel', () => end(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag && !drag.pending) end(true); });
  grid.addEventListener('dragstart', (e) => e.preventDefault());
  grid.addEventListener('contextmenu', (e) => { if (drag?.armed || document.body.classList.contains('gal-dragging')) e.preventDefault(); });

  // ---------- История на подредбата от ревизии ----------
  async function restoreRevision() {
    const rev = Number(revSel.value);
    if (!rev) { toast('Изберете подредба от историята.', true); return; }
    if (!(await confirmDialog(`Да се върне ли редът на снимките от ревизия ${rev}? Текущият ред остава в историята.`, { ok: 'Върни реда' }))) return;
    await flush();
    try {
      const r = await api(`${base()}/photos/layout/restore`, { json: { rev, expectedMtime: S.mtime } });
      past.push({ type: 'order', before: current(), after: r.order }); future.length = 0;
      S.bump(r); saved = r.order; renumber(r.order); if (r.cover) shared.cover = S.d.cover = r.cover;
      toast('Редът е върнат.'); redraw(); refreshInfo();
    } catch (e) { toast(e.message, true); }
  }

  async function refreshInfo() {
    if (S.isNew || !S.slug) return;
    try {
      const m = await api(`${base()}/photos`, { method: 'GET' });
      info.clear(); m.items.forEach((i) => info.set(i.file, i));
      revisions = m.revisions || [];
      revSel.replaceChildren(el('option', { value: '' }, '— изберете —'), ...revisions.map((r) => el('option', { value: String(r.rev) }, `ревизия ${r.rev} · ${new Date(r.created_at).toLocaleString('bg-BG')}${r.author ? ' · ' + r.author : ''}`)));
      draw();
    } catch { /* информацията е допълнителна */ }
  }

  draw(); refreshInfo();
  return {
    sent,
    root, draw, refreshInfo, trash, flush, viewer,
    /** След качване/изтриване/външна промяна: новите снимки в края, изчезналите – от избора; историята за отмяна се пази. */
    sync() { saved = current(); for (const f of [...sel]) if (!S.files.includes(f)) sel.delete(f); refreshInfo(); draw(); },
    markSaved() { saved = current(); draw(); },
  };
}
