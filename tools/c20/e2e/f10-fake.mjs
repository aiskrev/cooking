// Подменени SpeechRecognition и speechSynthesis за F10 и T04. Не са истински микрофон и глас.
/** Подмяната: настройките са в localStorage „f10-cfg“, дневникът – в window.__v */
export const fakeSpeech = () => {
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('f10-cfg') || '{}'); } catch { /* */ }
  const v = (window.__v = { cfg, spoken: [], cancels: 0, starts: 0, aborts: 0, installs: 0, speakMs: 40, rec: null, recs: [] });
  class Utterance { constructor(text) { this.text = text; } }
  let timer;
  const synth = {
    getVoices: () => (cfg.voices ?? [{ lang: 'bg-BG', localService: true }, { lang: 'en-US', localService: true }]),
    speak(u) { v.spoken.push(u.text); timer = setTimeout(() => u.onend?.(), v.speakMs); },
    cancel() { v.cancels++; clearTimeout(timer); },
    addEventListener() {}, removeEventListener() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true });
  class Rec {
    static async available() { return cfg.local ?? 'unavailable'; }
    static async install() { v.installs++; return cfg.install !== false; }
    start() {
      v.starts++; v.rec = this; v.recs.push(this); this.results = []; this.dead = false;
      if (cfg.fail) setTimeout(() => { this.onerror?.({ error: cfg.fail }); this.onend?.(); }, 20);
    }
    abort() { v.aborts++; this.dead = true; if (v.rec === this) v.rec = null; setTimeout(() => this.onend?.(), 0); }
    stop() { this.abort(); }
  }
  for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, name, { value: cfg.none ? undefined : Rec, configurable: true, writable: true });
  /** Една разпозната фраза; twice – браузърът повтаря същия резултат и после го дава като нов */
  window.__say = (text, confidence = 0.92, twice = false) => {
    const r = v.rec; if (!r) return false;
    const item = Object.assign([{ transcript: text, confidence }], { isFinal: true });
    const at = r.results.push(item) - 1; r.onresult?.({ resultIndex: at, results: r.results });
    if (twice) { r.onresult?.({ resultIndex: at, results: r.results }); const again = r.results.push(item) - 1; r.onresult?.({ resultIndex: again, results: r.results }); }
    return true;
  };
};
