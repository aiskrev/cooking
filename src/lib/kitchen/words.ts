// Еднакво сравняване на имена на продукти: главни букви, тирета, кавички и препинателни знаци не са разлика.
// Същите правила като apps/mobile/src/core/text.ts (там са записани по-бързо за Android); tests/pantry.test.mjs ги сверява върху истинските имена.
export const fold = (s: string): string =>
  s.normalize('NFC').toLocaleLowerCase('bg').replace(/ѝ/g, 'и').replace(/[„“”"«»'’‘`]/g, '').replace(/[‐‑‒–—―\-/.,;:()!?+&·]/g, ' ').replace(/\s+/g, ' ').trim();
export const words = (s: string): string[] => fold(s).split(' ').filter(Boolean);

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
