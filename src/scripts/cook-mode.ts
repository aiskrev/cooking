// Режим „готвене“: стъпка по стъпка, таймери и продължаване след презареждане, затворен раздел или рестарт на браузъра.
// Какво се пази и кога записът е годен: src/lib/cook/session.ts. Затварянето на прозореца НЕ завършва готвенето; завършва го само „Завърши“.
import { tc, locale, intl } from '../i18n/client';
import { tCook } from '../i18n/features/cook';
import { fit, isRunning, mergeTabs, moveTo, newTimer, parseSession, pauseTimer, runTimer, secondsLeft, settle, type CookRecipe, type CookSession, type Timer } from '../lib/cook/session';
import { getMe, hasSessionHint } from './account';
import { keepDel, keepGet, keepSet, onKeepChange } from './keep';
import { still } from './motion-pref';
import { loadWhenOpened } from './panel-load';
import { base, getChecks, getServings, setChecks, setServings } from './recipe-state';

interface Step { n: number; title: string; text: string; why: string; cue: string; avoid: string; time: number; photo?: string }
interface CookData extends CookRecipe { title: string; titles: { bg?: string; en?: string }; steps: Step[] }

const dataEl = document.getElementById('cook-data');
const openBtns = [...document.querySelectorAll<HTMLElement>('[data-cook-open]')];
const bar = document.querySelector<HTMLElement>('[data-cook-resume]');
const say = (s: string) => { const el = document.querySelector('[data-actions-status]'); if (el) el.textContent = s; };

/** За гласовото управление и други помощници: действията на отворения режим „готвене“ */
export interface CookControls {
  /** Стъпката, до която е стигнало започнатото готвене; null – няма започнато */
  readonly at: number | null;
  readonly open: boolean; readonly step: number; readonly steps: readonly Step[]; readonly dialog: HTMLDialogElement | null;
  start(): void; close(): void; next(): void; prev(): void; go(i: number): void; ingredients(show?: boolean): void;
  timer(action: 'start' | 'pause' | 'reset', minutes?: number): boolean;
  /** Пуснатите, спрените на пауза и изтеклите таймери по стъпки */
  timers(): { step: number; running: boolean; paused: boolean; up: boolean }[];
  /** Подготвя звука на таймера; вика се от натискане на бутон */
  prime(): void;
}
export let cook: CookControls | null = null;

if (dataEl && openBtns.length && typeof HTMLDialogElement !== 'undefined') cook = setup(JSON.parse(dataEl.textContent || '{}') as CookData);
loadWhenOpened(document.querySelector('[data-assist]'), () => import('./assist').then((m) => m.ready));

function setup(data: CookData): CookControls {
  const total = data.steps.length;
  let dlg: HTMLDialogElement | null = null;
  let idx = 0, wake: any = null, tick: number | undefined, opener: HTMLElement = openBtns[0];
  // Записът за тази рецепта на текущия профил. live: посетителят готви от тази страница и всяка промяна се пази;
  // преди „Продължи“ или „Започни отначало“ страницата само показва какво е записано.
  let owner: string | null = hasSessionHint() ? null : 'guest';
  let session: CookSession | null = null, live = false, asked = false, warned = false;

  // ---------- Запис ----------
  const sub = () => `${owner}:${data.id}`;
  const read = (): CookSession | null => {
    if (!owner) return null;
    const raw = keepGet('cook-session', sub());
    if (raw === undefined) return null;
    const s = parseSession(raw, data.id, Date.now());
    if (!s) keepDel('cook-session', sub()); // повреден или изтекъл
    return s;
  };
  function save(patch: Partial<CookSession> = {}): void {
    if (!live || !session) return;
    session = { ...session, ...patch, lang: locale, servings: getServings(), checks: getChecks(), at: Date.now() };
    if (!owner) return; // входът още се проверява; записва се веднага след това
    if (!keepSet('cook-session', sub(), session) && !warned) { warned = true; say(tCook(locale, 'nostore')); }
  }
  const fresh = (): CookSession => ({
    v: 1, id: data.id, lang: locale, titles: data.titles, rev: data.rev, keys: data.keys, step: 0, servings: getServings(), base, checks: getChecks(),
    timers: {}, started: Date.now(), at: Date.now(),
  });

  // ---------- Таймери ----------
  // Таймерът е на стъпката, не на екрана: преминаването към друга стъпка или затварянето на прозореца не го спира. Пази се краят
  // (абсолютно време), затова заспал раздел или закъснял браузър не забавят отброяването.
  const timers = (): Record<string, Timer> => session?.timers ?? {};
  const timerOf = (i: number): Timer => timers()[i] ?? newTimer(data.steps[i].time);
  const setTimer = (i: number, t: Timer | null) => {
    const { [i]: _old, ...rest } = timers();
    save({ timers: t ? { ...rest, [i]: t } : rest });
    run(); draw();
  };
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = (sec: number) => (sec >= 3600 ? `${Math.floor(sec / 3600)}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}` : `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`);

  let audio: AudioContext | null = null;
  /** Звукът е позволен само след действие на посетителя – затова се подготвя при „Старт“ */
  const unmute = () => { try { audio ??= new AudioContext(); audio.resume().catch(() => {}); } catch { audio = null; } };
  function ring(): void {
    try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.([300, 150, 300]); } catch { /* */ }
    if (!audio || audio.state !== 'running') return;
    for (let i = 0; i < 3; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * 0.4;
      o.frequency.value = 880; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.25, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.32);
    }
  }
  /** Краят се отбелязва в записа под общ ключ за разделите: сигналът е само в раздела, който пръв го е отбелязал */
  function expire(): void {
    const job = () => {
      const saved = read();
      if (!session) return;
      if (saved && saved.at > session.at) session = live ? mergeTabs(session, saved) : saved;
      const { timers: after, ended } = settle(session.timers, Date.now());
      if (!ended.length) return;
      session = { ...session, timers: after, at: Date.now() };
      if (owner) keepSet('cook-session', sub(), session);
      ring();
    };
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (locks) void locks.request(`cook-session:${sub()}`, job).then(() => { run(); draw(); }); else { job(); run(); draw(); }
  }
  function beat(): void {
    if (Object.values(timers()).some((t) => t.end !== undefined && t.end <= Date.now())) expire(); else draw();
  }
  function run(): void {
    const need = Object.values(timers()).some(isRunning);
    if (need && !tick) tick = window.setInterval(beat, 250);
    if (!need && tick) { clearInterval(tick); tick = undefined; }
  }

  // ---------- Прозорецът ----------
  const $ = <T extends HTMLElement>(s: string) => dlg!.querySelector<T>(s)!;
  async function lock() { try { wake = await (navigator as any).wakeLock?.request('screen'); } catch { wake = null; } if (!dlg?.open) unlock(); }
  function unlock() { try { wake?.release(); } catch { /* */ } wake = null; }

  function drawTimer(): void {
    if (!dlg) return;
    const s = data.steps[idx], now = Date.now(), all = timers();
    const own = all[idx] ?? (s.time ? timerOf(idx) : null);
    $('.ck-timer').hidden = !own;
    if (own) {
      const sec = secondsLeft(own, now);
      $('.ck-clock').textContent = clock(sec);
      // само при промяна: ако текстът се подмени между натискане и пускане, Safari не отчита докосването
      const label = tc(isRunning(own) ? 'cook.pause' : sec > 0 && sec < own.total ? 'cook.resume' : 'cook.start');
      if ($('.ck-start').textContent !== label) $('.ck-start').textContent = label;
      ($('.ck-start') as HTMLButtonElement).disabled = !isRunning(own) && sec <= 0;
      const done = own.up ? tc('cook.timeUp') : '';
      if ($('.ck-done').textContent !== done) $('.ck-done').textContent = done;
    }
    // Бутон към таймера на друга стъпка: работи или току-що е изтекъл
    const chip = $('.ck-running');
    const others = Object.entries(all).map(([k, t]) => [Number(k), t] as const).filter(([i, t]) => i !== idx && (isRunning(t) || t.up)).sort((a, b) => Number(!!b[1].up) - Number(!!a[1].up) || secondsLeft(a[1], now) - secondsLeft(b[1], now));
    chip.hidden = !others.length;
    if (others.length) {
      const [i, t] = others[0];
      const label = tc('cook.running', { n: i + 1, time: t.up ? tc('cook.timeUp') : clock(secondsLeft(t, now)) });
      chip.dataset.to = String(i); chip.classList.toggle('is-up', !!t.up);
      if (chip.textContent !== label) chip.textContent = label;
    }
    const alert = others.find(([, t]) => t.up);
    const text = alert ? tc('cook.running', { n: alert[0] + 1, time: tc('cook.timeUp') }) : '';
    if ($('.ck-alert').textContent !== text) $('.ck-alert').textContent = text;
  }
  /** Прелистване: предишната стъпка се плъзга настрани като копие, новата идва от другата страна. Кликовете не чакат. */
  let turning: Animation[] = [];
  function turn(dir: 1 | -1, change: () => void) {
    turning.forEach((a) => a.cancel()); turning = [];
    dlg!.querySelectorAll('.ck-page.is-old').forEach((el) => el.remove());
    const page = $('.ck-page');
    if (still() || !page.animate || !dlg!.open) { change(); return; }
    const old = page.cloneNode(true) as HTMLElement;
    old.classList.add('is-old'); old.setAttribute('aria-hidden', 'true'); old.inert = true;
    old.querySelectorAll('[role]').forEach((el) => el.removeAttribute('role'));
    const shift = $('.ck-main').scrollTop;
    change();
    page.after(old);
    const ease = 'cubic-bezier(0.22, 0.8, 0.24, 1)';
    const out = old.animate([{ opacity: 1, transform: `translate(0, ${-shift}px)` }, { opacity: 0, transform: `translate(${-20 * dir}px, ${-shift}px)` }], { duration: 180, easing: ease, fill: 'forwards' });
    const inn = page.animate([{ opacity: 0, transform: `translateX(${20 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: ease });
    out.onfinish = out.oncancel = () => old.remove();
    turning = [out, inn];
  }
  function show(i: number): void {
    const to = Math.max(0, Math.min(total - 1, i));
    asked = false;
    if (to === idx) { fill(); return; }
    const dir = to > idx ? 1 : -1;
    turn(dir, () => { idx = to; fill(); });
    save({ step: idx, photo: data.steps[idx].photo });
    document.dispatchEvent(new CustomEvent('cook:step', { detail: idx }));
  }
  function fill(): void {
    const s = data.steps[idx];
    $('.ck-progress').textContent = tc('cook.progress', { n: idx + 1, total });
    $('.ck-bar-fill').style.setProperty('--done', String((idx + 1) / total));
    $('.ck-title').textContent = s.title || tc('recipe.step', { n: idx + 1 });
    $('.ck-text').textContent = s.text;
    $('.ck-main').scrollTop = 0; // дългите стъпки се превъртат; следващата започва отгоре
    const notes = $('.ck-notes'); notes.replaceChildren();
    for (const [label, v, cls] of [[tc('recipe.why').replace(/:$/, ''), s.why, ''], [tc('recipe.cue').replace(/:$/, ''), s.cue, ''], [tc('recipe.avoid').replace(/:$/, ''), s.avoid, 'avoid']] as const) {
      if (!v) continue;
      const p = document.createElement('p'); p.className = 'ck-note ' + cls;
      const b = document.createElement('strong'); b.textContent = label + ': ';
      p.append(b, v); notes.appendChild(p);
    }
    // личните замени: същата бележка като под стъпката на страницата
    document.querySelectorAll(`#stapka-${s.n} .swap-note`).forEach((x) => { const p = document.createElement('p'); p.className = 'ck-note'; p.textContent = x.textContent; notes.appendChild(p); });
    drawTimer();
    const img = document.querySelector<HTMLImageElement>(`#stapka-${s.n} .step-photo img:not(.lqip)`);
    const ph = $('.ck-photo'); ph.replaceChildren();
    const src = img?.currentSrc || img?.src; // ленивите снимки още нямат currentSrc
    if (img && src) {
      const frame = document.createElement('span'), photo = document.createElement('span'), im = document.createElement('img');
      frame.className = 'frame frame-step'; frame.dataset.frame = 'step'; photo.className = 'photo';
      im.src = src; im.alt = img.closest('a')?.dataset.alt || document.querySelector<HTMLImageElement>(`.story-slide a[data-key="${CSS.escape(img.closest('a')?.dataset.key ?? '')}"] img:not(.lqip)`)?.alt || '';
      photo.append(im); frame.append(photo); ph.append(frame);
    }
    ph.hidden = !ph.firstChild;
    $('.ck-page').classList.toggle('has-photo', !ph.hidden);
    ($('.ck-prev') as HTMLButtonElement).disabled = idx === 0;
    drawNext();
  }
  function drawNext(): void {
    $('.ck-next').textContent = idx < total - 1 ? tc('cook.next') : tCook(locale, asked ? 'finish.timers' : 'finish');
    const note = asked ? tCook(locale, 'finish.ask') : '';
    if ($('.ck-ask').textContent !== note) $('.ck-ask').textContent = note;
  }
  function syncIngredients(): void {
    const list = $('.ck-ings'); list.replaceChildren();
    document.querySelectorAll<HTMLElement>('[data-recipe] [data-ing]').forEach((li) => {
      const src = li.querySelector<HTMLInputElement>('.ing-check')!;
      const row = document.createElement('li'), lab = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'ing-check'; cb.checked = src.checked;
      const span = document.createElement('span'); span.className = 'ing-text'; span.textContent = li.querySelector('.ing-text')!.textContent;
      cb.addEventListener('change', () => { src.checked = cb.checked; document.dispatchEvent(new CustomEvent('recipe:checked')); });
      lab.append(cb, span); row.appendChild(lab); list.appendChild(row);
    });
  }
  function panel(open?: boolean): void {
    const p = $('.ck-panel'); p.hidden = open === undefined ? !p.hidden : !open;
    $('.ck-ing-toggle').setAttribute('aria-expanded', String(!p.hidden)); if (!p.hidden) syncIngredients();
  }
  function toggleTimer(): void {
    const t = timerOf(idx), now = Date.now();
    if (isRunning(t)) { setTimer(idx, pauseTimer(t, now)); return; }
    if (t.left <= 0) return;
    unmute(); setTimer(idx, runTimer(t, now));
  }
  function build(): void {
    dlg = document.createElement('dialog');
    dlg.className = 'cook';
    dlg.setAttribute('aria-label', tc('cook.label', { title: data.title }));
    dlg.innerHTML = `
      <div class="ck-top"><div><p class="ck-recipe"></p><p class="ck-progress" aria-live="polite"></p><p class="ck-alert sr-only" role="status"></p></div>
        <div class="ck-top-btns"><button type="button" class="ck-btn ck-running" hidden></button><button type="button" class="ck-btn ck-voice" aria-expanded="false" aria-controls="ck-voice-panel"></button><button type="button" class="ck-btn ck-assist" aria-expanded="false" aria-controls="ck-assist-panel"></button><button type="button" class="ck-btn ck-ing-toggle" aria-expanded="false"></button><button type="button" class="ck-btn ck-close"></button></div></div>
      <div class="ck-bar"><div class="ck-bar-fill"></div></div>
      <div class="ck-main" tabindex="0"><div class="ck-page"><div class="ck-step"><h2 class="ck-title"></h2><p class="ck-text"></p><div class="ck-notes"></div>
        <div class="ck-timer" hidden><span class="ck-clock" role="timer"></span><button type="button" class="ck-btn ck-start"></button><button type="button" class="ck-btn ck-reset"></button><span class="ck-done" role="status"></span></div></div>
        <div class="ck-photo"></div></div>
        <aside class="ck-panel" hidden><h3></h3><ul class="ck-ings"></ul></aside></div>
      <div class="ck-foot"><button type="button" class="ck-btn ck-prev"></button><p class="ck-ask" role="status"></p><button type="button" class="ck-btn primary ck-next"></button></div>`;
    document.body.appendChild(dlg);
    $('.ck-recipe').textContent = data.title;
    $('.ck-ing-toggle').textContent = tc('cook.ingredients');
    $('.ck-voice').textContent = tCook(locale, 'voice.open');
    // четенето и гласовите команди (F10) се теглят чак тук
    $('.ck-voice').addEventListener('click', (e) => {
      const button = e.currentTarget as HTMLElement;
      void import('./cook-voice').then((m) => m.toggleVoice(api, button)).catch(() => { $('.ck-ask').textContent = tCook(locale, 'voice.fail'); });
    });
    // помощ по правила (F07): същият разговор като в страницата
    const help = $('.ck-assist'); help.textContent = tCook(locale, 'assist.open'); help.hidden = !document.getElementById('assist-data');
    help.addEventListener('click', () => void import('./assist').then((m) => m.toggleAssist(api, help)).catch(() => { $('.ck-ask').textContent = tCook(locale, 'assist.fail'); }));
    $('.ck-close').textContent = tc('cook.close');
    $('.ck-reset').textContent = tc('cook.reset');
    $('.ck-prev').textContent = tc('cook.prev');
    $('.ck-panel h3').textContent = tc('cook.ingredients');
    $('.ck-close').addEventListener('click', () => dlg!.close());
    $('.ck-prev').addEventListener('click', () => show(idx - 1));
    $('.ck-next').addEventListener('click', () => { if (idx < total - 1) show(idx + 1); else tryFinish(); });
    $('.ck-ing-toggle').addEventListener('click', () => panel());
    $('.ck-running').addEventListener('click', (e) => show(Number((e.currentTarget as HTMLElement).dataset.to)));
    $('.ck-start').addEventListener('click', toggleTimer);
    $('.ck-reset').addEventListener('click', () => setTimer(idx, null));
    dlg.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); if (idx < total - 1) show(idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    });
    // Затваряне: готвенето остава започнато, таймерите работят, лентата на страницата предлага продължаване
    dlg.addEventListener('close', () => { save(); unlock(); document.documentElement.classList.remove('lb-open'); drawBar(); document.dispatchEvent(new CustomEvent('cook:close')); (opener.isConnected && !opener.closest('[hidden]') ? opener : openBtns[0]).focus(); });
  }
  function present(from?: HTMLElement): void {
    if (!dlg) build();
    if (dlg!.open) return;
    opener = from ?? openBtns[0];
    asked = false; fill(); void lock();
    document.documentElement.classList.add('lb-open');
    dlg!.showModal();
    document.dispatchEvent(new CustomEvent('cook:open'));
  }

  // ---------- Продължи / Започни отначало / Завърши ----------
  function restore(s: CookSession): void { session = s; live = true; setServings(s.servings); setChecks(s.checks); idx = s.step; save(); run(); }
  function resume(from?: HTMLElement): void {
    if (live && session) { present(from); return; } // същата страница: позицията е в паметта
    const s = read();
    if (!s) { restart(from); return; }
    const f = fit(s, data);
    if (f.kind === 'same') restore({ ...s, step: f.step });
    else if (f.step !== null) restore(moveTo(s, data, f.step));
    else { drawBar(); bar?.scrollIntoView({ block: 'center' }); bar?.focus(); return; } // стъпката я няма: избира посетителят
    present(from);
  }
  function restart(from?: HTMLElement): void {
    const had = !!session;
    session = null; live = true; idx = 0; run();
    if (had) setChecks([]);
    session = fresh(); save();
    if (had) say(tCook(locale, 'restarted'));
    present(from);
  }
  function tryFinish(): void {
    if (!asked && Object.values(timers()).some(isRunning)) { asked = true; drawNext(); return; }
    finish();
  }
  function finish(): void {
    const detail = { id: data.id, servings: getServings(), titles: data.titles, started: session?.started ?? Date.now() };
    if (owner) keepDel('cook-session', sub());
    session = null; live = false; asked = false; idx = 0; run(); setChecks([]);
    dlg?.close(); drawBar(); say(tCook(locale, 'finished'));
    document.dispatchEvent(new CustomEvent('cook:finished', { detail })); // дневникът предлага запис (F17)
  }

  // ---------- Лентата на страницата ----------
  const when = (at: number) => new Intl.DateTimeFormat(intl, { dateStyle: 'medium', timeStyle: 'short' }).format(at);
  let shown = '';
  function drawBar(): void {
    const go = bar?.querySelector<HTMLButtonElement>('[data-resume-go]');
    const f = session ? fit(session, data) : null;
    const open = !!session && !dlg?.open;
    for (const b of openBtns) {
      b.dataset.label ??= b.textContent!.trim();
      const label = session && f?.step !== null ? tCook(locale, 'resume.go', { n: (f?.step ?? 0) + 1 }) : b.dataset.label;
      if (!b.closest('[data-quick-bar]') && b.textContent !== label) b.textContent = label;
    }
    if (!bar || !go) return;
    bar.hidden = !open;
    if (!session || !f) { shown = ''; return; }
    const now = Date.now();
    const list = Object.entries(session.timers).filter(([, t]) => t.up || isRunning(t) || t.left < t.total).map(([k, t]) => {
      const n = Number(k) + 1;
      return t.up ? tCook(locale, 'timer.up', { n }) : tCook(locale, isRunning(t) ? 'timer.at' : 'timer.paused', { n, time: clock(secondsLeft(t, now)) });
    });
    const at = f.step ?? session.step;
    const lines = [
      f.kind === 'changed' ? tCook(locale, f.step === null ? 'resume.changedLost' : 'resume.changed', { n: at + 1 }) : tCook(locale, 'resume.lead', { n: at + 1, total, portions: tCook.n(locale, 'portions', session.servings) }),
      tCook(locale, 'resume.saved', { when: when(session.at) }),
    ];
    const key = JSON.stringify([lines, at, f.step]);
    if (key !== shown) {
      shown = key;
      bar.querySelector('[data-resume-lead]')!.textContent = lines[0];
      bar.querySelector('[data-resume-at]')!.textContent = lines[1];
      go.hidden = f.step === null; go.textContent = tCook(locale, 'resume.go', { n: at + 1 });
    }
    const box = bar.querySelector<HTMLElement>('[data-resume-timers]')!, text = list.join(' · ');
    box.hidden = !list.length;
    if (box.textContent !== text) box.textContent = text;
    const note = bar.querySelector<HTMLElement>('[data-resume-note]')!; note.hidden = !Object.values(session.timers).some(isRunning);
  }
  const draw = () => { drawTimer(); drawBar(); };

  bar?.querySelector('[data-resume-go]')?.addEventListener('click', (e) => resume(e.currentTarget as HTMLElement));
  bar?.querySelector('[data-resume-restart]')?.addEventListener('click', (e) => restart(e.currentTarget as HTMLElement));
  bar?.querySelector('[data-resume-finish]')?.addEventListener('click', finish);
  openBtns.forEach((btn) => btn.addEventListener('click', () => resume(btn)));

  document.addEventListener('recipe:scaled', () => { save(); if (dlg?.open && !$('.ck-panel').hidden) syncIngredients(); });
  document.addEventListener('recipe:checked', () => save());
  document.addEventListener('recipe:swapped', () => { if (dlg?.open && !$('.ck-panel').hidden) syncIngredients(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); else { if (dlg?.open) void lock(); beat(); } });
  window.addEventListener('pagehide', () => save());
  window.addEventListener('pageshow', (e) => { if (e.persisted) { adopt(); beat(); } });

  /** Записът от хранилището: при отваряне, при промяна от друг раздел и при смяна на профила */
  function adopt(): void {
    const s = read();
    if (live && session) {
      if (!s) { // завършено в друг раздел
        if (keepGet('cook-session', sub()) === undefined && owner) { session = null; live = false; dlg?.close(); setChecks([]); }
      } else if (s.rev === session.rev && s.at > session.at) {
        session = mergeTabs(session, s); live = false; setServings(s.servings); setChecks(s.checks); live = true;
      }
    } else session = s;
    run(); draw();
  }
  onKeepChange('cook-session', (changed) => { if (owner && (changed === undefined || changed === sub())) adopt(); });
  // Вход и изход: записите на един профил не се показват на друг. Започнатото при изход остава при профила; страницата се изчиства.
  const setOwner = (id: number | null) => {
    const next = id === null ? 'guest' : `u${id}`;
    if (next === owner) return;
    const first = owner === null;
    owner = next;
    if (first && live) { save(); return; }
    if (live) { live = false; dlg?.close(); setChecks([]); setServings(base); }
    session = null; idx = 0; adopt();
  };
  document.addEventListener('account:change', (e) => setOwner((e as CustomEvent<{ id: number } | null>).detail?.id ?? null));
  if (owner === null) void getMe().then((r) => setOwner(r.user?.id ?? null));
  adopt();

  const api: CookControls = {
    get at() { return !session ? null : live ? idx : fit(session, data).step; },
    get open() { return !!dlg?.open; }, get step() { return idx; }, steps: data.steps, get dialog() { return dlg; },
    start: () => resume(), close: () => dlg?.close(), next: () => { if (idx < total - 1) show(idx + 1); }, prev: () => show(idx - 1), go: show,
    ingredients: (v) => { if (dlg?.open) panel(v); },
    timer(action, minutes) {
      if (!live) return false;
      const now = Date.now(), cur = timers()[idx] ?? (minutes || data.steps[idx].time ? newTimer(minutes || data.steps[idx].time) : null);
      if (!cur) return false;
      if (action === 'reset') { setTimer(idx, null); return true; }
      if (action === 'pause') { if (!isRunning(cur)) return false; setTimer(idx, pauseTimer(cur, now)); return true; }
      const t = minutes ? newTimer(minutes) : cur;
      if (isRunning(t) || t.left <= 0) return false;
      unmute(); setTimer(idx, runTimer(t, now)); return true;
    },
    timers: () => Object.entries(timers()).map(([k, t]) => ({ step: Number(k), running: isRunning(t), paused: !isRunning(t) && !t.up, up: !!t.up })),
    prime: unmute,
  };
  return api;
}
