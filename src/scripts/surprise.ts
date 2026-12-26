// Прозорецът „Изненадай ме“. Правилата за избора са в src/lib/search/surprise.ts, условията от текста – същите като в търсенето.
// „Добави в менюто“ се появява, когато страницата обяви менюто с <html data-menu-add>; натискането праща document → CustomEvent('menu:add', { detail: { id } }).
import { formatDate, formatMinutes } from '../i18n';
import { hrefc, locale, tc } from '../i18n/client';
import { tSurprise } from '../i18n/features/surprise';
import { chipLabel, whyText } from '../lib/search/describe';
import type { Hit } from '../lib/search/match';
import { parse, type Parsed } from '../lib/search/parse';
import { MOODS, cleanRecent, pick, pool, remember, type Mood } from '../lib/search/surprise';
import type { CuisineName } from '../lib/search/types';
import { api, getMe, localFavorites, setLocalFavorites } from './account';
import { confirmOn, paintCounts } from './confirm';
import { keepGet, keepSet } from './keep';
import type { KitchenRecipe } from './kitchen-data';
import { still } from './motion-pref';
import { loadSearch, type SearchData } from './search-data';
import { searchState } from './search-state';

const ts = (key: Parameters<typeof tSurprise>[1], p?: Record<string, string | number>) => tSurprise(locale, key, p);
/** Извиква се веднъж, при първото отваряне (src/scripts/surprise-open.ts); връща какво да става при всяко отваряне */
export function setup(box: HTMLDialogElement): () => void {
  const $ = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const form = $<HTMLFormElement>('[data-form]'), extra = $<HTMLInputElement>('#surprise-extra'), read = $('[data-read]'), status = $('[data-status]'), slot = $('[data-card]'), actions = $('[data-actions]'), help = $('[data-help]'), allergy = $('[data-allergy]');
  const next = $<HTMLButtonElement>('[data-next]'), view = $<HTMLAnchorElement>('[data-view]'), save = $<HTMLButtonElement>('[data-save]'), menu = $<HTMLButtonElement>('[data-to-menu]');
  const cuisines: CuisineName[] = JSON.parse(box.querySelector('[data-cuisines]')!.textContent || '[]');
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const timeLabel = (b: string) => tc(`search.time.${b.slice(1)}` as any);
  let data: SearchData | undefined, shown: KitchenRecipe | undefined, timer: number | undefined, seq = 0;
  let member: Set<string> | undefined; // любимите от профила; undefined – без вход

  const moods = (): Mood[] => MOODS.filter((m) => form.querySelector<HTMLInputElement>(`input[value="${m}"]`)!.checked);
  const conditions = (): Parsed => parse(extra.value, { locale, cuisines, vocab: data?.vocab, mode: 'smart' });

  function reasons(h: Hit<KitchenRecipe>, m: Mood[]): string[] {
    const r = h.r, out = m.map((x) => (x === 'quick' ? ts('r.quick', { t: formatMinutes(locale, r.m) }) : x === 'traditional' ? ts('r.traditional', { name: box.dataset.traditional! }) : x === 'new' ? ts('r.new', { date: formatDate(locale, new Date(`${r.d}T00:00:00Z`)) }) : x === 'dessert' ? ts('r.dessert') : ts('r.guests', { n: r.s })));
    // едно и също нещо не се казва два пъти
    const said = (k: string) => (k === 'time' && m.includes('quick')) || (k === 'servings' && m.includes('guests')) || (k === 'dish' && m.includes('dessert'));
    out.push(...h.v.why.filter((w) => !said(w.kind)).map((w) => whyText(locale, w, cuisines)));
    return out.length ? out : [ts('r.random')];
  }
  function card(h: Hit<KitchenRecipe>, m: Mood[]) {
    const r = h.r, art = el('article', 'card surprise-card'), body = el('div', 'card-body'), title = el('h3', 'card-title'), a = el('a', '', r.n), why = el('p', 'surprise-why');
    art.dataset.id = r.i;
    if (r.im) { const media = el('span', 'card-media frame frame-card'), photo = el('span', 'photo'), img = el('img'); media.dataset.frame = 'card'; [img.src, img.width, img.height] = r.im; img.alt = ''; photo.append(img); media.append(photo); art.append(media); }
    a.href = r.u; title.append(a);
    body.append(el('p', 'card-meta', [r.c, formatMinutes(locale, r.m), data!.index.r[r.i][4][2]].filter(Boolean).join(' · ')), title);
    why.append(el('span', 'surprise-why-label', ts('why')), ` ${reasons(h, m).join('; ')}.`); body.append(why); art.append(body);
    return art;
  }
  const button = (text: string, act: () => void) => { const b = el('button', 'btn secondary', text); b.type = 'button'; b.addEventListener('click', act); return b; };
  function empty(text: string, ...extraActions: HTMLElement[]) { shown = undefined; slot.replaceChildren(); actions.hidden = true; status.textContent = text; help.replaceChildren(...extraActions); help.hidden = !extraActions.length; }

  function describe(p: Parsed) {
    const list = p.plain ? [] : p.chips.filter((c) => c.kind !== 'text').map((c) => chipLabel(locale, c, p, cuisines)), manual = Object.values(searchState.manual).some(Boolean);
    const text = [list.length ? ts('conditions', { list: list.join(', ') }) : '', p.text ? ts('ignored', { word: p.text }) : '', manual ? ts('manual') : ''].filter(Boolean).join(' ');
    read.textContent = text; read.hidden = !text;
    allergy.hidden = !p.exclude.length && !p.diet;
  }
  /** Ново предложение. Нищо не чака анимацията: картата и бутоните са готови веднага. */
  async function suggest() {
    clearTimeout(timer);
    const my = ++seq;
    if (!data) {
      empty(ts('loading'));
      try { data = await loadSearch(timeLabel); } catch { if (my === seq) empty(ts('fail'), button(ts('retry'), () => void suggest())); return; }
      if (my !== seq) return;
    }
    const p = conditions(), m = moods(), found = pool(data.matcher, data.kitchen.recipes, m, p, searchState.manual), recent = cleanRecent(keepGet('surprise-recent'));
    describe(p);
    const got = pick(found.sure, recent, Math.random);
    if (!got) {
      if (!found.doubtful) return empty(ts('none'));
      const link = el('a', 'btn secondary', ts('none.search')); link.href = `${hrefc('search')}?${new URLSearchParams({ q: p.q, mode: 'smart' })}`;
      return empty(ts('none.doubt', { names: p.exclude.map((x) => x.label).join(', ') || chipLabel(locale, p.chips.find((c) => c.kind === 'diet')!, p, cuisines) }), link);
    }
    const node = card(got.hit, m);
    shown = got.hit.r;
    keepSet('surprise-recent', undefined, remember(recent, shown.i, got.again ? found.sure.map((h) => h.r.i) : []));
    slot.replaceChildren(node); help.hidden = true; actions.hidden = false; view.href = shown.u;
    next.disabled = got.only; menu.hidden = !document.documentElement.hasAttribute('data-menu-add');
    status.textContent = got.only ? ts('only') : got.again ? ts('again') : ts('shown', { title: shown.n });
    paintSave();
    if (!still() && node.animate) node.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }

  // ---- Любими: същият списък като бутона в рецептата ----
  const saved = (id: string) => (member ? member.has(id) : localFavorites().includes(id));
  function paintSave() { if (!shown) return; const on = saved(shown.i); save.setAttribute('aria-pressed', String(on)); save.textContent = ts(on ? 'saved' : 'save'); }
  async function loadMember() {
    const { user } = await getMe(); if (!user) { member = undefined; return; }
    try { member = new Set((await api<{ favorites: Array<{ slug: string }> }>('/api/account/favorites')).favorites.map((f) => f.slug)); } catch { member = new Set(); }
    paintSave();
  }
  save.addEventListener('click', async () => {
    if (!shown || save.hasAttribute('aria-busy')) return;
    const id = shown.i, add = !saved(id);
    if (!member) {
      const l = localFavorites().filter((x) => x !== id); setLocalFavorites(add ? [...l, id] : l); paintSave();
      if (localFavorites().includes(id) === add) { if (add) confirmOn(save); paintCounts(add ? 'favorites' : undefined); } else status.textContent = ts('save.fail');
      return;
    }
    const set = member, put = (on: boolean) => { if (on) set.add(id); else set.delete(id); paintSave(); };
    put(add); save.setAttribute('aria-busy', 'true');
    try { await api(`/api/account/favorites/${id}`, add ? 'PUT' : 'DELETE', add ? {} : undefined); if (add && shown?.i === id) confirmOn(save); } catch { put(!add); status.textContent = ts('save.fail'); } finally { save.removeAttribute('aria-busy'); }
  });
  menu.addEventListener('click', () => { if (shown) document.dispatchEvent(new CustomEvent('menu:add', { detail: { id: shown.i } })); });

  next.addEventListener('click', () => void suggest());
  form.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'mood') void suggest(); });
  extra.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(() => void suggest(), 400); });
  form.addEventListener('submit', (e) => { e.preventDefault(); void suggest(); });
  box.addEventListener('close', () => { clearTimeout(timer); seq++; });
  return () => {
    const q = searchState.parsed; if (q) extra.value = q.q; // в търсенето важат условията от страницата
    void loadMember(); void suggest();
  };
}
