// Данните на помощника за страницата на рецептата: само това, което страницата няма другаде като данни. Чиста част (тества се); page.ts я свързва с каталога.
import { formatMinutes, href, termLabel, type Locale } from '../../i18n';
import { ingredientNames, possibleAllergens } from '../allergens.mjs';
import { coreTempGiven, coreTempNeed } from '../food-safety.mjs';
import type { Quote } from '../guides/facts';
import { TECHNIQUES } from '../guides/registry';
import { CONCEPTS } from '../search/concepts';
import { readIngredient } from '../search/concept-text';
import { productOf } from '../shopping/needs';
import data from '../swap/swaps.json';
import { stemOf } from '../swap/rules';
import { ingsOf, partsOf, versionOf, type Doc } from './source';
import type { AssistPage, Tech } from './types';

/** swaps.json казва как продуктът се нарича в стъпките; за останалите – последното съществително от името */
const WORDS = data.words as Record<string, { bg: string; en: string }>;
export function rowWords(locale: Locale, bg: readonly { n: string }[], en: readonly { n: string }[]): AssistPage['rows'] {
  return bg.map((b, i) => {
    const e = en[i]?.n ?? '', p = productOf(b.n, e || undefined); if (!p) return { w: '', c: [] };
    const own = locale === 'bg' ? b.n : e || b.n;
    const lv = [...readIngredient(b.n, e).levels], ids = (is: boolean) => lv.filter(([, n]) => (n === 3) === is).map(([k]) => CONCEPTS[k]!.id), m = ids(false);
    return { w: WORDS[p.key]?.[locale] ?? stemOf(own, locale), c: ids(true), ...(m.length ? { m } : {}) };
  });
}
/** Страницата на техниката, ако има такава, и дословните редове в нея */
export interface TechGuide { name: string; url: string; quotes: readonly Quote[] }
interface Full extends Doc { method: string[]; allergens: string[]; prepTime: number; cookTime: number; restTime: number }
export function buildPage(locale: Locale, id: string, d: Full, bg: Full, en: Doc | undefined, guide: (key: string) => TechGuide | undefined, title: (id: string) => string): AssistPage {
  const label = (a: string) => termLabel(locale, 'allergen', a) ?? a, may = (possibleAllergens(bg.allergens, ingredientNames(bg.ingredients), en ? ingredientNames(en.ingredients) : []) as string[]).filter((a) => !bg.allergens.includes(a));
  const tech = (key: string, own: boolean): Tech[] => {
    const g = guide(key), name = g?.name ?? termLabel(locale, 'method', key); if (!name) return [];
    const quotes = own && g ? g.quotes.filter((q) => q.id !== id && title(q.id)).slice(0, 2).map((q) => ({ text: q.text, name: title(q.id), url: href(locale, 'recipes', q.id) })) : [];
    return [{ key, name, ...(g ? { url: g.url } : {}), ...(quotes.length ? { quotes } : {}) }];
  };
  const own = bg.method.flatMap((m) => (TECHNIQUES.some((t) => t.key === m) ? tech(m, true) : [])), rest = TECHNIQUES.filter((t) => !bg.method.includes(t.key)).flatMap((t) => tech(t.key, false));
  const need = coreTempNeed(bg), m = (n: number) => formatMinutes(locale, n);
  return {
    v: versionOf(locale, d, bg), parts: partsOf(d, bg),
    times: { prep: m(d.prepTime), cook: m(d.cookTime), ...(d.restTime ? { rest: m(d.restTime) } : {}), total: m(d.prepTime + d.cookTime + d.restTime) },
    al: bg.allergens.map(label), may: may.map(label), ...(need && !coreTempGiven(bg) ? { core: need === 'кайма' ? 'mince' : 'poultry' } : {}),
    rows: rowWords(locale, ingsOf(bg), en ? ingsOf(en) : []), tech: [...own, ...rest], own: own.length,
  };
}
