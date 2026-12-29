// Гласът в режим „готвене“ (F10): четене на стъпката и гласови команди. Този модул се тегли чак при натискане на „Глас“.
// Разборът на командите е в src/lib/voice/, четенето и слушането – в src/scripts/voice/. Нищо не се записва и не се праща към сайта.
import { locale } from '../i18n/client';
import { tVoice } from '../i18n/features/voice';
import { parseCommand, type VoiceCommand } from '../lib/voice/commands';
import { AFTER_SPEECH_MS, createGate } from '../lib/voice/gate';
import type { CookControls } from './cook-mode';
import { canListen, createListener, installLocal, localState, type ListenFail } from './voice/listen';
import { createSpeaker } from './voice/speak';
import cssUrl from '../styles/voice.css?url';

const CONFIRM_MS = 15000;
type Key = Parameters<typeof tVoice>[1];
const tv = (k: Key, p?: Record<string, string | number>) => tVoice(locale, k, p);
const TAG = locale === 'bg' ? 'bg-BG' : 'en-US';

let ui: ReturnType<typeof create> | null = null, styles: Promise<void> | null = null;

/** Стилът се добавя чак тук (не с import): иначе Astro го вгражда във всяка рецепта */
function style(): Promise<void> {
  return (styles ??= new Promise((done) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = cssUrl; link.onload = link.onerror = () => done();
    document.head.appendChild(link);
  }));
}

export async function toggleVoice(cook: CookControls, button: HTMLElement): Promise<void> {
  await style();
  if (!cook.dialog || !cook.open) return;
  ui ??= create(cook, cook.dialog);
  ui.toggle(button);
}

function create(cook: CookControls, dlg: HTMLDialogElement) {
  const box = document.createElement('section');
  box.className = 'cv'; box.id = 'ck-voice-panel'; box.hidden = true; box.setAttribute('aria-label', tv('label'));
  box.innerHTML = `
    <div class="cv-row">
      <button type="button" class="ck-btn cv-read"></button><button type="button" class="ck-btn cv-hush" hidden></button>
      <button type="button" class="ck-btn cv-mic"></button><button type="button" class="ck-btn cv-stop" hidden></button>
      <span class="cv-state" hidden><span class="cv-dot" aria-hidden="true"></span><span class="cv-state-text"></span></span>
    </div>
    <div class="cv-ask" hidden tabindex="-1">
      <h3></h3><p class="cv-how"></p><p class="cv-ours"></p><p class="cv-install-note" hidden></p>
      <div class="cv-row"><button type="button" class="ck-btn primary cv-on"></button><button type="button" class="ck-btn cv-install" hidden></button><button type="button" class="ck-btn cv-later"></button></div>
    </div>
    <p class="cv-where" hidden></p>
    <p class="cv-msg" role="status"></p>
    <div class="cv-confirm cv-row" hidden><button type="button" class="ck-btn primary cv-yes"></button><button type="button" class="ck-btn cv-no"></button></div>
    <p class="cv-note" hidden></p>
    <details class="cv-help"><summary></summary><p></p></details>`;
  dlg.querySelector('.ck-bar')!.after(box);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const put = (s: string, text: string) => { const el = $(s); if (el.textContent !== text) el.textContent = text; };
  put('.cv-read', tv('read')); put('.cv-hush', tv('hush')); put('.cv-mic', tv('mic')); put('.cv-stop', tv('mic.stop'));
  put('.cv-ask h3', tv('ask.title')); put('.cv-ours', tv('ask.ours')); put('.cv-on', tv('ask.on')); put('.cv-install', tv('ask.install')); put('.cv-later', tv('ask.later'));
  put('.cv-install-note', tv('ask.install.note')); put('.cv-yes', tv('yes')); put('.cv-no', tv('no'));
  put('.cv-help summary', tv('help')); put('.cv-help p', tv('help.list'));

  const msg = (text: string) => put('.cv-msg', text);
  const gate = createGate();
  let pending: (() => void) | null = null, pendingTimer = 0, releaseTimer = 0, agreed = false, onDevice = false, opener: HTMLElement | null = null;

  // ---------- Четене ----------
  const speaker = createSpeaker(locale, (on) => {
    gate.speaking(on, Date.now());
    clearTimeout(releaseTimer);
    if (on) listener.hold(); else releaseTimer = window.setTimeout(() => { listener.release(); draw(); }, AFTER_SPEECH_MS);
    draw();
  });
  async function read(): Promise<void> {
    const s = cook.steps[cook.step];
    const r = await speaker.speak([s.title, s.text].filter(Boolean).join('. '), (remote) => { put('.cv-note', remote ? tv('speak.remote') : ''); $('.cv-note').hidden = !remote; });
    if (r === 'no-support') msg(tv('no.synth')); else if (r === 'no-voice') msg(tv('no.voice')); else if (r === 'failed') msg(tv('speak.fail'));
  }

  // ---------- Слушане ----------
  const listener = createListener({
    tag: TAG,
    onText(text, confidence) {
      if (!cook.open || !gate.accept(text, Date.now())) return;
      const c = parseCommand(text, locale, confidence);
      if (!c) { if (!pending) msg(tv('unknown')); return; }
      obey(c);
    },
    onFail(why: ListenFail) {
      draw(); msg(tv(`fail.${why}`));
      // разпознаването на устройството не тръгна: не минаваме мълчаливо към услугата на браузъра – посетителят избира пак
      if (onDevice && (why === 'service' || why === 'lang')) { agreed = false; onDevice = false; }
    },
  });
  function listen(): void {
    // езиковият пакет може да се тегли дълго: ако междувременно разделът е скрит или режимът затворен, микрофонът не тръгва
    if (!cook.open || box.hidden || document.visibilityState === 'hidden') return;
    agreed = true; $('.cv-ask').hidden = true;
    cook.prime(); // звукът на таймера: позволен е само след натискане
    gate.reset(); msg(tv('on')); listener.start(onDevice);
    if (speaker.speaking) listener.hold();
    draw();
    if (listener.on) $('.cv-stop').focus();
  }
  function hush(): void { listener.stop(); clearPending(); draw(); }
  async function ask(): Promise<void> {
    if (!canListen()) { msg(tv('no.listen')); return; }
    if (agreed) { listen(); return; }
    const state = await localState(TAG);
    if (box.hidden) return;
    onDevice = state === 'available';
    const install = state === 'downloadable' || state === 'downloading';
    put('.cv-how', tv(onDevice ? 'ask.local' : 'ask.cloud'));
    $('.cv-install').hidden = $('.cv-install-note').hidden = !install;
    msg(''); $('.cv-ask').hidden = false; $('.cv-ask').focus();
  }

  // ---------- Команди ----------
  function clearPending(): void { pending = null; clearTimeout(pendingTimer); $('.cv-confirm').hidden = true; }
  function question(text: string, run: () => void): void {
    clearPending(); pending = run; msg(text); $('.cv-confirm').hidden = false; $('.cv-confirm').scrollIntoView({ block: 'nearest' });
    pendingTimer = window.setTimeout(() => { clearPending(); msg(tv('cancelled')); }, CONFIRM_MS);
  }
  function answer(yes: boolean): void {
    const run = pending;
    if (!run) return;
    const had = $('.cv-confirm').contains(document.activeElement);
    clearPending();
    if (yes) run(); else msg(tv('cancelled'));
    if (had) ($(listener.on ? '.cv-stop' : '.cv-read')).focus();
  }
  const duration = (m: number) => new Intl.ListFormat(TAG, { type: 'conjunction' }).format(
    ([['hour', Math.floor(m / 60)], ['minute', Math.floor(m % 60)], ['second', Math.round((m * 60) % 60)]] as const)
      .filter(([, n]) => n).map(([unit, n]) => new Intl.NumberFormat(TAG, { style: 'unit', unit, unitDisplay: 'long' }).format(n)));

  /** Изпълнява командата или пита. sure – вече е потвърдена */
  function obey(c: VoiceCommand, sure = false): void {
    if (c.action === 'yes' || c.action === 'no') { answer(c.action === 'yes'); return; }
    clearPending();
    const check = (text: string, run: () => void) => (sure || !c.confirm ? run() : question(text, run));
    const here = cook.step, timers = cook.timers(), own = timers.find((t) => t.step === here);
    switch (c.action) {
      case 'next': case 'prev': {
        const next = c.action === 'next';
        if (next ? here >= cook.steps.length - 1 : here <= 0) { msg(tv(next ? 'last' : 'first')); return; }
        check(tv(`q.${c.action}`), () => { msg(''); if (next) cook.next(); else cook.prev(); });
        return;
      }
      case 'repeat': case 'read': check(tv(`q.${c.action}`), () => { msg(''); void read(); }); return;
      case 'ingredients': case 'ingredients-hide': {
        const on = c.action === 'ingredients';
        check(tv(`q.${c.action}`), () => { cook.ingredients(on); msg(tv(on ? 'ing.on' : 'ing.off')); });
        return;
      }
      case 'timer-start': {
        const m = c.minutes, start = () => {
          const t = cook.timers().find((x) => x.step === cook.step);
          if (cook.timer('start', m)) msg(tv('timer.started'));
          else msg(tv(t?.running ? 'timer.running' : t?.up ? 'timer.over' : 'timer.notime'));
        };
        if (m && own && (own.running || own.paused)) { question(tv('q.timer-replace', { time: duration(m) }), () => { cook.timer('reset'); start(); }); return; }
        if (!m && !own && !cook.steps[here].time) { msg(tv('timer.notime')); return; }
        check(m ? tv('q.timer-start.min', { time: duration(m) }) : tv('q.timer-start'), start);
        return;
      }
      case 'timer-pause': {
        if (own?.running) { check(tv('q.timer-pause'), () => { msg(tv(cook.timer('pause') ? 'timer.paused' : 'timer.none')); }); return; }
        const other = timers.filter((t) => t.running);
        if (other.length !== 1) { msg(tv(other.length ? 'timer.many' : 'timer.none')); return; }
        const i = other[0].step; // таймерът е на друга стъпка: първо се пита
        question(tv('q.timer-pause.step', { n: i + 1 }), () => { cook.go(i); msg(tv(cook.timer('pause') ? 'timer.paused' : 'timer.none')); });
        return;
      }
      case 'timer-reset': {
        const active = timers.filter((t) => t.running || t.paused || t.up);
        const target = active.find((t) => t.step === here) ?? (active.length === 1 ? active[0] : null);
        if (!target) { msg(tv(active.length ? 'timer.many' : 'timer.none')); return; }
        const clear = () => { cook.go(target.step); msg(tv(cook.timer('reset') ? 'timer.cleared' : 'timer.none')); };
        // отмяната губи отброеното: за таймер, който още не е изтекъл, се пита
        if (target.step !== here) question(tv('q.timer-reset.step', { n: target.step + 1 }), clear);
        else if (!sure && !target.up) question(tv('q.timer-reset'), clear);
        else clear();
      }
    }
  }

  // ---------- Екран ----------
  function draw(): void {
    const on = listener.on;
    $('.cv-hush').hidden = !speaker.speaking;
    $('.cv-mic').hidden = on; $('.cv-stop').hidden = !on;
    $('.cv-state').hidden = !on; $('.cv-state').classList.toggle('is-held', speaker.speaking);
    put('.cv-state-text', on ? tv(speaker.speaking ? 'held' : 'listening') : '');
    $('.cv-where').hidden = !on; put('.cv-where', on ? tv(onDevice ? 'where.local' : 'where.cloud') : '');
    dlg.classList.toggle('is-listening', on);
  }
  function shut(): void {
    speaker.stop(); clearTimeout(releaseTimer); hush();
    box.hidden = true; $('.cv-ask').hidden = true; msg(''); dlg.classList.remove('has-voice'); opener?.setAttribute('aria-expanded', 'false');
  }

  $('.cv-read').addEventListener('click', () => { msg(''); void read(); });
  $('.cv-hush').addEventListener('click', () => { speaker.stop(); $('.cv-read').focus(); });
  $('.cv-mic').addEventListener('click', () => void ask());
  $('.cv-on').addEventListener('click', listen);
  $('.cv-later').addEventListener('click', () => { $('.cv-ask').hidden = true; $('.cv-mic').focus(); });
  $('.cv-install').addEventListener('click', () => {
    const job = installLocal(TAG); // веднага в обработчика: браузърът иска натискане
    msg(tv('installing'));
    void job.then((ok) => { if (box.hidden || $('.cv-ask').hidden) return; if (!ok) { msg(tv('install.fail')); return; } onDevice = true; listen(); });
  });
  $('.cv-stop').addEventListener('click', () => { hush(); msg(tv('off')); $('.cv-mic').focus(); });
  $('.cv-yes').addEventListener('click', () => answer(true));
  $('.cv-no').addEventListener('click', () => answer(false));

  // смяна на стъпката (с ръка или с глас): старото четене и въпросът вече не важат
  document.addEventListener('cook:step', () => { speaker.stop(); clearPending(); });
  document.addEventListener('cook:close', shut);
  const away = () => { const was = listener.on; speaker.stop(); hush(); if (was) msg(tv('off.hidden')); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') away(); });
  window.addEventListener('pagehide', away);

  return {
    toggle(button: HTMLElement) {
      opener = button;
      if (!box.hidden) { shut(); return; }
      box.hidden = false; dlg.classList.add('has-voice'); button.setAttribute('aria-expanded', 'true'); draw(); $('.cv-read').focus();
    },
  };
}
