// Думите от самите рецепти: за продукти извън concepts.ts („без каперси“) и за поправка на правописа. Без речници отвън.
import type { SearchIndex } from './types.ts';

const VOWEL = /[аоеияю]$/;
/** Груба основа на българска дума: „тиквите“, „тиква“, „тикви“ → „тикв“ */
function stemBg(w: string): string {
  if (w.length < 4) return w;
  let s = w;
  if (/(?:[ая]та|[ое]то|[иа]те)$/.test(s) && s.length > 5) s = s.slice(0, -2);
  else if (/[ъя]т$/.test(s) && s.length > 5) s = s.slice(0, -2);
  if (/[а-я]{3}ове$/.test(s)) return s.slice(0, -3);
  if (VOWEL.test(s) && s.length > 3) s = s.slice(0, -1);
  return s.replace(/ц$/, 'к');
}
function stemEn(w: string): string {
  if (w.length < 4) return w;
  if (/ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/(?:ch|sh|ss|x|o)es$/.test(w)) return w.slice(0, -2);
  if (/[^aeiou]ves$/.test(w) || w === 'leaves') return `${w.slice(0, -3)}f`;
  return /[^su]s$/.test(w) && !/is$/.test(w) ? w.slice(0, -1) : w;
}
export const stem = (w: string): string => (/[а-я]/.test(w) ? stemBg(w) : stemEn(w));
export const wordsOf = (s: string): string[] => s.normalize('NFC').toLowerCase().match(/\p{L}[\p{L}\p{M}'’]*/gu) ?? [];
export const stemsOf = (s: string): string[] => wordsOf(s).map(stem);
/** Има ли в текста тези думи една до друга */
export function hasPhrase(text: readonly string[], phrase: readonly string[]): boolean {
  if (!phrase.length) return false;
  for (let i = 0; i + phrase.length <= text.length; i++) if (phrase.every((w, k) => text[i + k] === w)) return true;
  return false;
}

export interface Vocab {
  /** съседни думи в някоя съставка */
  phrase(words: readonly string[]): boolean;
  /** сама по себе си е име на продукт („тиква“), а не прилагателно („зеленчуков“) */
  product(word: string): boolean;
  /** поне веднъж е последната дума от името на съставка („каперси, отцедени“), т.е. съществително, а не определение („краве“) */
  head(word: string): boolean;
  /** среща се някъде в съставки, етикети, заглавия */
  knows(word: string): boolean;
  words: readonly string[];
}
export function makeVocab(idx: Pick<SearchIndex, 'l' | 't'>, products: readonly string[], titles: readonly string[]): Vocab {
  const lines = idx.l.map((x) => stemsOf(x[0])), known = new Set<string>(), words = new Set<string>(), single = new Set<string>(), heads = new Set(idx.l.map((x) => stemsOf(x[0].split(/[,(]/)[0]).at(-1) ?? ''));
  for (const s of [...idx.l.map((x) => x[0]), ...idx.t.map((x) => x[0]), ...products, ...titles]) for (const w of wordsOf(s)) { words.add(w); known.add(stem(w)); }
  for (const p of products) { const w = stemsOf(p); if (w.length === 1) single.add(w[0]); }
  const seen = new Map<string, boolean>();
  const phrase = (ws: readonly string[]) => {
    const p = ws.map(stem), k = p.join(' ');
    let v = seen.get(k); if (v === undefined) seen.set(k, (v = lines.some((l) => hasPhrase(l, p))));
    return v;
  };
  return { phrase, product: (w) => single.has(stem(w)), head: (w) => heads.has(stem(w)), knows: (w) => known.has(stem(w)), words: [...words] };
}
