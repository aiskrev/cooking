// V6 Списък на рецептите: избор, масови и единични действия (премести, архивирай, премахни от сайта, изтрий), запомняне на изгледа.
import { api, toast, toastAction, confirmDialog, el } from '/admin/assets/admin.js';

const page = JSON.parse(document.getElementById('page-data')?.textContent || '{}');
const PREF = 'acs-recipes-prefs';

// Запомняне на последните филтри и изглед (само когато адресът е без параметри)
try {
  if (!location.search) {
    const saved = localStorage.getItem(PREF);
    if (saved && saved !== '?') location.replace('/admin/recipes' + saved);
  } else localStorage.setItem(PREF, location.search);
} catch { /* без съхранение */ }

// Съобщение след изтриване от редактора
try {
  const f = JSON.parse(sessionStorage.getItem('acs-flash') || 'null');
  if (f) {
    sessionStorage.removeItem('acs-flash');
    if (f.publish) toastAction(f.msg, { label: 'Публикувай сега', onAction: () => { location.href = '/admin/publish'; }, ms: 15000 }); else toast(f.msg);
  }
} catch { /* няма */ }

const chks = () => [...document.querySelectorAll('.rc-chk')];
const chosen = () => chks().filter((c) => c.checked).map((c) => c.dataset.slug);
const titleOf = (slug) => document.querySelector(`.rc-actions[data-slug="${CSS.escape(slug)}"]`)?.dataset.title || slug;
const bar = document.getElementById('rc-bar'), count = document.getElementById('rc-count');
let last = null;
const paint = () => {
  const n = chosen().length;
  bar.hidden = !n; count.textContent = `Избрани: ${n}`;
  chks().forEach((c) => c.closest('tr, .rc-card')?.classList.toggle('sel', c.checked));
};
document.addEventListener('click', (e) => {
  const c = e.target.closest('.rc-chk'); if (!c) return;
  if (e.shiftKey && last && last !== c) { // диапазон
    const all = chks(), a = all.indexOf(last), b = all.indexOf(c);
    for (const x of all.slice(Math.min(a, b), Math.max(a, b) + 1)) x.checked = c.checked;
  }
  last = c; paint();
});
document.getElementById('rc-all')?.addEventListener('change', (e) => { chks().forEach((c) => { c.checked = e.target.checked; }); paint(); });

/** Отговорът на масово действие: никога „успех“ при частичен провал. */
function report(verb, out) {
  if (out.ok) { toast(`${verb}: ${out.done} от ${out.total}.`); return true; }
  const bad = out.results.filter((r) => !r.ok).slice(0, 3).map((r) => `„${titleOf(r.slug)}“: ${r.error}`).join(' · ');
  toast(`${verb}: ${out.done} от ${out.total}. Неуспешни: ${out.failed}. ${bad}`, true);
  return false;
}
const after = (out, publishHint, ok) => {
  if (publishHint && out.done) toastAction(`Готово: ${out.done}. Промените още не са на сайта.`, { label: 'Публикувай сега', onAction: () => { location.href = '/admin/publish'; }, ms: 20000 });
  setTimeout(() => location.reload(), out.ok ? (publishHint ? 2500 : 700) : 4500);
};

async function runBulk(action, slugs, params = {}) {
  const out = await api('/admin/api/recipes/bulk', { json: { action, slugs, ...params } }).catch((err) => (err.data?.results ? err.data : (toast(err.message, true), null)));
  return out;
}

/** Диалог „Премести“: категория и/или национална кухня (с търсене, въвеждането е в списък от съществуващите). */
function moveDialog(slugs) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.setAttribute('aria-label', 'Преместване на рецепти');
    const cat = el('input', { id: 'mv-cat', list: 'mv-cats', autocomplete: 'off', placeholder: 'Започнете да пишете категория…' });
    const cui = el('input', { id: 'mv-cui', list: 'mv-cuis', autocomplete: 'off', placeholder: 'Започнете да пишете кухня…' });
    const add = el('input', { type: 'checkbox', id: 'mv-add' });
    const close = (v) => { d.close(); d.remove(); resolve(v); };
    const go = el('button', { type: 'button', class: 'btn', onclick: () => {
      const c = cat.value.trim(), k = page.cuisines.find((x) => x.bg === cui.value.trim());
      if (c && !page.categories.includes(c)) { toast('Изберете съществуваща категория от списъка.', true); return; }
      if (cui.value.trim() && !k) { toast('Изберете съществуваща кухня от списъка.', true); return; }
      if (!c && !k) { toast('Изберете категория или кухня.', true); return; }
      close({ category: c || null, cuisine: k?.id ?? null, add: add.checked });
    } }, 'Премести');
    d.append(el('h2', {}, slugs.length === 1 ? `Преместване: ${titleOf(slugs[0])}` : `Преместване на ${slugs.length} рецепти`),
      el('p', { class: 'muted small' }, 'Рецептата остава същата – запазват се адресът, снимките, преводът, коментарите и оценките. Променя се само мястото ѝ. Сайтът се обновява при „Публикувай промените“.'),
      el('div', { class: 'field' }, el('label', { for: 'mv-cat' }, 'Нова категория'), cat, el('datalist', { id: 'mv-cats' }, page.categories.map((x) => el('option', { value: x })))),
      el('div', { class: 'field' }, el('label', { for: 'mv-cui' }, 'Нова национална кухня'), cui, el('datalist', { id: 'mv-cuis' }, page.cuisines.map((x) => el('option', { value: x.bg })))),
      el('label', { class: 'small' }, add, ' Добави кухнята към съществуващите (вместо да ги замени)'),
      el('div', { class: 'btn-row' }, go, el('button', { type: 'button', class: 'btn ghost', onclick: () => close(null) }, 'Отказ')));
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(null); });
    document.body.append(d); d.showModal(); cat.focus();
  });
}

async function doMove(slugs) {
  const v = await moveDialog(slugs); if (!v) return;
  let last = null, any = 0;
  if (v.category) { last = await runBulk('category', slugs, { category: v.category }); if (last) { any += last.done; if (!report('Категорията е сменена', last)) { after(last, true); return; } } }
  if (v.cuisine) { last = await runBulk(v.add ? 'cuisine-add' : 'cuisine', slugs, { cuisine: v.cuisine }); if (last) { any += last.done; report('Кухнята е сменена', last); } }
  if (last) after({ ok: last.ok, done: any || last.done }, true);
}

async function doTrash(slugs) {
  let live = 0, photos = 0, tr = 0;
  const impacts = []; // за всички избрани (до bulkMax), на порции
  for (let i = 0; i < slugs.length; i += 25) impacts.push(...await Promise.all(slugs.slice(i, i + 25).map((s) => api(`/admin/api/recipes/${encodeURIComponent(s)}/impact`, { method: 'GET' }).catch(() => null))));
  for (const i of impacts) if (i) { if (i.live) live++; photos += i.photos; if (i.hasTranslation) tr++; }
  const names = slugs.slice(0, 10).map(titleOf).join('; ') + (slugs.length > 10 ? ` … и още ${slugs.length - 10}` : '');
  const msg = `${slugs.length === 1 ? 'Рецептата ще се премести' : `${slugs.length} рецепти ще се преместят`} в кошчето за рецепти: ${names}. Публикувани сега на сайта: ${live}. Езикови версии за изтриване от сайта: BG${tr ? ' и EN (' + tr + ')' : ''}. Снимки: ${photos}. Всичко се пази и може да бъде възстановено.${live ? ' От сайта рецептите изчезват едва след „Публикувай промените“.' : ''}`;
  if (!(await confirmDialog(msg, { ok: slugs.length === 1 ? 'Премести в кошчето' : `Премести ${slugs.length} в кошчето`, danger: true }))) return;
  const out = await runBulk('trash', slugs); if (!out) return;
  report('В кошчето', out); after(out, live > 0);
}

async function doSimple(action, slugs, verb, text, ok) {
  if (!(await confirmDialog(text, { ok }))) return;
  const out = await runBulk(action, slugs); if (!out) return;
  report(verb, out); after(out, true);
}

const ACTS = {
  move: (s) => doMove(s),
  trash: (s) => doTrash(s),
  publish: (s) => doSimple('publish', s, 'Маркирани за публикуване', `${s.length === 1 ? `„${titleOf(s[0])}“ ще бъде маркирана` : `${s.length} рецепти ще бъдат маркирани`} за публикуване. На сайта се появяват след „Публикувай промените“. Рецепти с непълни данни се пропускат и се показват поотделно.`, 'Маркирай'),
  archive: (s) => doSimple('archive', s, 'Архивирани', `${s.length === 1 ? `„${titleOf(s[0])}“ ще бъде архивирана` : `${s.length} рецепти ще бъдат архивирани`}. Архивираните рецепти не се показват на сайта, но се пазят и могат да се върнат. Изтриването е друго действие.`, 'Архивирай'),
  unpublish: (s) => doSimple('unpublish', s, 'Свалени от сайта', `${s.length === 1 ? `„${titleOf(s[0])}“ ще бъде` : `${s.length} рецепти ще бъдат`} върната в чернова и премахната от сайта след публикуване. Нищо не се изтрива.`, 'Премахни от сайта'),
};

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (b) {
    const row = b.closest('.rc-actions'); const slug = row.dataset.slug;
    if (b.dataset.act === 'dup') {
      b.disabled = true; // двойно натискане = едно копие; при успех страницата се сменя
      try { const r = await api(`/admin/api/recipes/${encodeURIComponent(slug)}/duplicate`, { json: {} }); location.href = r.url; } catch (err) { toast(err.message, true); b.disabled = false; }
      return;
    }
    await ACTS[b.dataset.act]?.([slug]); return;
  }
  const g = e.target.closest('[data-bulk]');
  if (g) {
    if (g.dataset.bulk === 'clear') { chks().forEach((c) => { c.checked = false; }); const all = document.getElementById('rc-all'); if (all) all.checked = false; paint(); return; }
    const s = chosen(); if (!s.length) return;
    if (s.length > (page.bulkMax || 200)) { toast(`Най-много ${page.bulkMax} рецепти наведнъж.`, true); return; }
    await ACTS[g.dataset.bulk]?.(s);
  }
});
