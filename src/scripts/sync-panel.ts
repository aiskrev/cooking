// F19: разделът „Синхронизация“ в настройките на профила. Зарежда се при отваряне на „Настройки“.
import { intl, locale } from '../i18n/client';
import { tSync } from '../i18n/features/sync';
import { NEEDS_DIARY, pending, view, type Category } from '../lib/sync/core';
import { ApiError, api } from './account';
import { canonCategories, disable, enable, load, preview, retry, Stop, type Preview } from './sync-run';
import { statusText } from './sync-diary';
import { syncFlag } from './sync-flag';

const x = (k: Parameters<typeof tSync>[1], p?: Record<string, string | number>) => tSync(locale, k, p);
let ready = false;

export function open(recipes: Record<string, { t: string; u: string }>): void {
  if (ready) return;
  const root = document.querySelector<HTMLElement>('[data-snc]'); if (!root) return;
  ready = true;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(`[data-snc-${s}]`)!;
  const form = $<HTMLFormElement>('form'), status = $('status'), review = $('review'), stop = $('stop');
  const boxes = [...form.querySelectorAll<HTMLInputElement>('[name=cat]')], buttons = [...root.querySelectorAll<HTMLButtonElement>('button')];
  const chosen = () => canonCategories(boxes.filter((b) => b.checked).map((b) => b.value as Category));
  let found: Preview | null = null, message = '';
  const active = () => { const f = syncFlag(); return !!f?.ok; };
  const say = (t: string) => { message = t; status.textContent = t; };
  const why = (e: unknown) => (e instanceof Stop ? x(`st.${e.to}`) : x('fail', { why: e instanceof ApiError ? e.message : x('fail.net') }));
  function paint(): void {
    const on = active();
    $('now').hidden = $('off').hidden = !on; $('look').textContent = x(on ? 'look.on' : 'look');
    if (!message) { const t = statusText() || x('st.off'); if (status.textContent !== t) status.textContent = t; }
    const f = syncFlag(), s = f && on ? load(f.u) : null;
    $('copies-link').hidden = !s || !Object.keys(view(s, 'copy')).length;
    const cols = s ? Object.entries(view(s, 'collection')) : [], items = s ? Object.keys(view(s, 'collection_item')) : [], ul = $('cols').querySelector('ul')!;
    $('cols').hidden = !cols.length;
    ul.replaceChildren(...cols.map(([id, c]) => {
      const li = document.createElement('li'); li.append(`${c.name}: `);
      items.filter((i) => i.startsWith(`${id}.`)).map((i) => i.slice(id.length + 1)).forEach((slug, n) => { const r = recipes[slug]; if (n) li.append(', '); li.append(r ? Object.assign(document.createElement('a'), { href: r.u, textContent: r.t }) : slug); });
      return li;
    }));
  }
  const set = (on: readonly Category[]) => { for (const b of boxes) b.checked = on.includes(b.value as Category); link(); };
  /** Бележките и снимките са към дневника: без него не могат да се изберат */
  function link(): void { const diary = boxes.find((b) => b.value === 'diary')!.checked; for (const b of boxes) if (NEEDS_DIARY.includes(b.value as Category)) { b.disabled = !diary; if (!diary) b.checked = false; } }
  async function act(text: string, fn: () => Promise<void>): Promise<void> {
    for (const b of buttons) b.disabled = true;
    say(text);
    try { await fn(); } catch (e) { say(why(e)); } finally { for (const b of buttons) b.disabled = false; paint(); }
  }
  const close = (focus: HTMLElement) => { review.hidden = stop.hidden = true; found = null; focus.focus(); };

  form.addEventListener('change', () => { link(); review.hidden = true; found = null; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const on = chosen(); stop.hidden = true;
    if (!on.length) { say(x('need')); boxes[0]!.focus(); return; }
    void act(x('looking'), async () => {
      found = await preview(on);
      $('rows').replaceChildren(...found.rows.map((r) => { const tr = document.createElement('tr'); tr.dataset.sncRow = r.category; const th = Object.assign(document.createElement('th'), { scope: 'row', textContent: x(`cat.${r.category}`) }); tr.append(th, ...[r.here, r.there, r.differ].map((n) => Object.assign(document.createElement('td'), { textContent: String(n) }))); return tr; }));
      const differ = found.rows.some((r) => r.differ > 0);
      $('note').textContent = [x(differ ? 'note.differ' : 'note.plain'), found.left.notes || found.left.photos ? x('note.left') : ''].filter(Boolean).join(' ');
      $('prefer').hidden = !differ; review.hidden = false; say(''); review.focus();
    });
  });
  $('leave').addEventListener('click', () => { close($('look')); set(active() ? syncFlag()!.on : []); say(x('left')); });
  $('merge').addEventListener('click', () => { const p = found; if (!p) return; const prefer = review.querySelector<HTMLInputElement>('[name=snc-prefer]:checked')?.value === 'browser' ? 'browser' : 'profile'; void act(x('working'), async () => { await enable(p, p.rows.map((r) => r.category), prefer); close($('look')); say(''); }); });
  $('now').addEventListener('click', () => { say(''); void retry(); });
  $('off').addEventListener('click', () => { const left = pending(load(syncFlag()!.u)) > 0; review.hidden = true; stop.hidden = false; $('stop-left').hidden = true; $('stop-yes').textContent = x('stop.yes'); delete stop.dataset.force; if (left) say(''); stop.focus(); });
  $('stop-no').addEventListener('click', () => close($('off')));
  const halt = (wipe: boolean) => act(x('st.busy'), async () => {
    try { await disable(wipe, stop.dataset.force === '1'); } catch (e) {
      if (!(e instanceof Stop && e.to === 'wait')) throw e;
      stop.dataset.force = '1'; const p = $('stop-left'); p.textContent = x('stop.left'); p.hidden = false; $('stop-yes').textContent = x('stop.anyway'); say(''); return;
    }
    close($('look')); set([]); say('');
  });
  $('stop-yes').addEventListener('click', () => void halt(false));
  $('stop-wipe').addEventListener('click', () => void halt(true));

  // ---------- телефони ----------
  const fmt = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', year: 'numeric' });
  interface Device { id: string; name: string; lastSeenAt: number }
  async function devices(): Promise<void> {
    const { devices: all } = await api<{ devices: Device[] }>('/api/account/sync/v1/devices');
    $('nodev').hidden = all.length > 0;
    $('devices').replaceChildren(...all.map((d) => {
      const li = document.createElement('li'), b = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn', textContent: x('device.remove') });
      b.setAttribute('aria-label', `${x('device.remove')}: ${d.name}`);
      b.addEventListener('click', async () => { b.disabled = true; try { await api(`/api/account/sync/v1/devices/${d.id}`, 'DELETE'); $('devout').textContent = x('device.removed'); await devices(); } catch (e) { b.disabled = false; $('devout').textContent = why(e); } });
      li.append(`${d.name} · ${x('device.seen', { date: fmt.format(d.lastSeenAt) })} `, b); return li;
    }));
  }
  document.querySelector('[data-revoke]')?.addEventListener('click', () => setTimeout(() => void devices().catch(() => {}), 1500));
  void devices().catch((e) => { $('devout').textContent = why(e); });

  document.addEventListener('profile-sync:status', () => { if (syncFlag()) message = ''; paint(); });
  document.addEventListener('profile-sync:changed', paint);
  const f = syncFlag(); set(f?.on ?? []);
  paint();
}
