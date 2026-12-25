// Еднакво сравняване на текст: главни букви, интервали, тирета, кавички.
const exact = (s: string): string =>
  s.normalize('NFC').toLocaleLowerCase('bg').replace(/ѝ/g, 'и').replace(/[„“”"«»'’‘`]/g, '').replace(/[‐‑‒–—―\-/.,;:()!?+&·]/g, ' ').replace(/\s+/g, ' ').trim();
const QUOTES = new Set([...'„“”"«»\'’‘`'].map((c) => c.charCodeAt(0)));
const GAPS = new Set([...'‐‑‒–—―-/.,;:()!?+&· \t\n\r\u00a0'].map((c) => c.charCodeAt(0)));
/**
 * Същото като exact(), но без normalize и toLowerCase за обикновените букви: на Android всяко тяхно извикване минава през
 * системата и за целия каталог отнемаше десетки секунди. Непознат знак връща към точния път.
 */
export function fold(s: string): string {
  let out = '', gap = false;
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (GAPS.has(c)) { gap = out !== ''; continue; }
    if (QUOTES.has(c)) continue;
    if (c >= 0x41 && c <= 0x5a) c += 32; // A–Z
    else if (c > 0x7e) {
      if (c >= 0x410 && c <= 0x42f) c += 32; // А–Я
      else if (c === 0x45d || c === 0x40d) c = 0x438; // ѝ
      else if (c >= 0xc0 && c <= 0xde && c !== 0xd7) c += 32; // À–Þ
      else if (!((c >= 0x430 && c <= 0x44f) || (c >= 0xdf && c <= 0xff) || (c >= 0xbc && c <= 0xbe) || c === 0xb0)) return exact(s);
    } else if (c < 0x20) return exact(s);
    if (gap) { out += ' '; gap = false; }
    out += String.fromCharCode(c);
  }
  return out;
}
export const words = (s: string): string[] => fold(s).split(' ').filter(Boolean);
export { exact as foldExact };

const LATIN: [string, string][] = [['sht', 'щ'], ['sh', 'ш'], ['ch', 'ч'], ['zh', 'ж'], ['ts', 'ц'], ['yu', 'ю'], ['ya', 'я'], ...[...'abvgdeziyklmnoprstufhc'].map((l, i): [string, string] => [l, 'абвгдезийклмнопрстуфхц'[i]])];
/** „tikva“ → „тиква“ за хора без българска клавиатура; всичко, което не е чиста латиница, остава както е. */
export function fromLatin(s: string): string {
  if (!/^[a-z ]+$/i.test(s)) return s;
  let out = '';
  for (let i = 0, t = s.toLowerCase(); i < t.length;) {
    const hit = LATIN.find(([l]) => t.startsWith(l, i));
    out += hit ? hit[1] : t[i]; i += hit ? hit[0].length : 1;
  }
  return out;
}
