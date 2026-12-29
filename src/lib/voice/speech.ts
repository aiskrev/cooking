// Четене на глас: кой глас и на какви части. Чиста логика – тества се без браузър.

export interface VoiceInfo { lang: string; localService?: boolean; default?: boolean }

/** Глас за езика на страницата; предпочита се гласът на самото устройство (текстът не напуска устройството) */
export function pickVoice<T extends VoiceInfo>(voices: readonly T[], lang: 'bg' | 'en'): T | null {
  const fit = voices.filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang);
  const score = (v: T) => (v.localService ? 4 : 0) + (v.default ? 2 : 0) + (/^en[-_](gb|us)$/i.test(v.lang) ? 1 : 0);
  return fit.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Някои браузъри прекъсват дълъг текст по средата: чете се изречение по изречение, най-много max знака наведнъж */
export function chunks(text: string, max = 180): string[] {
  const out: string[] = [];
  for (let s of text.split(/(?<=[.!?…])\s+|\n+/)) {
    s = s.trim();
    while (s.length > max) {
      let cut = s.lastIndexOf(' ', max);
      if (cut < max / 3) cut = max;
      out.push(s.slice(0, cut).trim()); s = s.slice(cut).trim();
    }
    if (s) out.push(s);
  }
  return out;
}
