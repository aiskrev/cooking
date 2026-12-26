// Разпознаване на глас (SpeechRecognition). Нищо не тръгва само: start() се вика единствено след изрично включване.
// Звукът и текстът не минават през нашия сървър; дали напускат устройството, решава браузърът (виж processLocally).

export type ListenFail = 'denied' | 'service' | 'nomic' | 'network' | 'lang' | 'unstable';
export type LocalState = 'available' | 'downloadable' | 'downloading' | 'unavailable';

const Recognition = (): any => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
export const canListen = (): boolean => typeof Recognition() === 'function';

/** Може ли браузърът да разпознава този език на самото устройство. Старите браузъри нямат available() – тогава „не“. */
export async function localState(tag: string): Promise<LocalState> {
  try { return (await Recognition()?.available?.({ langs: [tag], processLocally: true })) ?? 'unavailable'; } catch { return 'unavailable'; }
}
/** Изтегляне на езиковия пакет на браузъра; трябва да се вика направо от натискане на бутон */
export async function installLocal(tag: string): Promise<boolean> {
  try { return (await Recognition()?.install?.({ langs: [tag], processLocally: true })) === true; } catch { return false; }
}

const FAIL: Record<string, ListenFail> = { 'not-allowed': 'denied', 'service-not-allowed': 'service', 'audio-capture': 'nomic', network: 'network', 'language-not-supported': 'lang' };

export function createListener(o: { tag: string; onText: (text: string, confidence: number) => void; onFail: (why: ListenFail) => void }) {
  let rec: any = null, on = false, held = false, local = false, quick = 0, since = 0, again = 0;
  const drop = () => { const r = rec; rec = null; try { r?.abort(); } catch { /* */ } };
  const fail = (why: ListenFail) => { stop(); o.onFail(why); };
  function open(): void {
    clearTimeout(again);
    if (!on || held || rec) return;
    const r = new (Recognition())(), done = new Set<number>();
    r.lang = o.tag; r.continuous = true; r.interimResults = false; r.maxAlternatives = 1;
    if (local) r.processLocally = true;
    r.onresult = (e: any) => {
      if (rec !== r || !on || held) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res.isFinal || done.has(i)) continue;
        done.add(i);
        o.onText(String(res[0]?.transcript ?? ''), Number(res[0]?.confidence) || 0);
      }
    };
    r.onerror = (e: any) => { if (rec === r && FAIL[e.error]) fail(FAIL[e.error]); }; // „no-speech“ и „aborted“ не са грешка: следва onend
    r.onend = () => {
      if (rec !== r) return;
      rec = null;
      if (!on || held) return;
      // браузърът прекъсва сам след тишина – пускаме пак; ако веднага спира отново и отново, не въртим безкрайно
      quick = Date.now() - since < 1000 ? quick + 1 : 0;
      if (quick >= 4) { fail('unstable'); return; }
      again = window.setTimeout(open, 300);
    };
    rec = r; since = Date.now();
    try { r.start(); } catch { rec = null; fail('unstable'); }
  }
  function stop(): void { on = false; held = false; clearTimeout(again); drop(); }
  return {
    get on() { return on; },
    start(onDevice: boolean): void { stop(); on = true; local = onDevice; quick = 0; open(); },
    stop,
    /** Докато сайтът чете, микрофонът не слуша */
    hold(): void { if (!on) return; held = true; clearTimeout(again); drop(); },
    release(): void { if (!on || !held) return; held = false; quick = 0; open(); },
  };
}
