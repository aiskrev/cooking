// Четене на глас (speechSynthesis). Не зависи от разпознаването и работи без микрофон.
import { chunks, pickVoice } from '../../lib/voice/speech';

export type SpeakResult = 'done' | 'stopped' | 'no-support' | 'no-voice' | 'failed';

export function createSpeaker(lang: 'bg' | 'en', onSpeaking: (on: boolean) => void) {
  const synth = typeof window.speechSynthesis === 'object' && typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
  let turn = 0, speaking = false, keep: SpeechSynthesisUtterance | null = null, finish: ((r: SpeakResult) => void) | null = null, watch = 0;
  const set = (on: boolean) => { if (on !== speaking) { speaking = on; onSpeaking(on); } };
  const end = (r: SpeakResult) => { clearTimeout(watch); const f = finish; finish = null; keep = null; set(false); f?.(r); };

  /** Гласовете идват със закъснение в някои браузъри – изчаква се веднъж */
  const voices = (): Promise<SpeechSynthesisVoice[]> => {
    const now = synth!.getVoices();
    if (now.length) return Promise.resolve(now);
    return new Promise((res) => {
      const done = () => { clearTimeout(timer); synth!.removeEventListener?.('voiceschanged', done); res(synth!.getVoices()); };
      const timer = setTimeout(done, 1500);
      synth!.addEventListener?.('voiceschanged', done);
    });
  };
  function stop(): void {
    turn++;
    if (!speaking && !finish) return;
    try { synth?.cancel(); } catch { /* */ }
    end('stopped');
  }
  async function speak(text: string, onVoice?: (remote: boolean) => void): Promise<SpeakResult> {
    if (!synth) return 'no-support';
    stop();
    const mine = turn, all = await voices();
    if (mine !== turn) return 'stopped';
    const voice = pickVoice(all, lang);
    if (!voice) return 'no-voice';
    onVoice?.(voice.localService === false);
    const parts = chunks(text);
    return new Promise<SpeakResult>((res) => {
      finish = res;
      let i = 0;
      const next = () => {
        if (mine !== turn) return;
        const part = parts[i++];
        if (part === undefined) { end('done'); return; }
        const u = new SpeechSynthesisUtterance(part);
        u.voice = voice; u.lang = voice.lang;
        u.onend = () => { if (keep === u) next(); };
        u.onerror = () => { if (keep === u) end('failed'); };
        keep = u; // без препратка някои браузъри губят събитието за край
        // ако браузърът мълчи и не съобщи край, слушането не бива да остане спряно завинаги
        clearTimeout(watch);
        watch = window.setTimeout(() => { if (keep === u) { try { synth.cancel(); } catch { /* */ } end('failed'); } }, 6000 + part.length * 150);
        synth.speak(u);
      };
      set(true); next();
    });
  }
  return { supported: !!synth, speak, stop, get speaking() { return speaking; } };
}
