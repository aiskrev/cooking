// Данните за търсенето с условия и „Изненадай ме“: kitchen.json + search.json, веднъж на страница, при първа нужда.
// При грешка: отказ към извикалия (съобщение и „Опитай пак“) – никога непроверени резултати.
import { locale } from '../i18n/client';
import { loadKitchen, type KitchenIndex, type KitchenRecipe } from './kitchen-data';
import { makeMatcher, type Matcher } from '../lib/search/match';
import { makeVocab, type Vocab } from '../lib/search/vocab';
import type { SearchIndex } from '../lib/search/types';

export interface SearchData { kitchen: KitchenIndex; index: SearchIndex; matcher: Matcher<KitchenRecipe>; vocab: Vocab }
let pending: Promise<SearchData> | null = null;
export function loadSearch(timeLabel: (bucket: string) => string): Promise<SearchData> {
  return (pending ??= Promise.all([loadKitchen(), fetch(`/${locale}/search.json`).then(async (r) => {
    if (!r.ok) throw new Error(`search.json: ${r.status}`);
    const v = (await r.json()) as SearchIndex;
    if (v.v !== 1 || v.locale !== locale || !Array.isArray(v.l) || !v.r) throw new Error('search.json: непознат вид');
    return v;
  })]).then(([kitchen, index]) => ({
    kitchen, index, matcher: makeMatcher(index, kitchen.recipes, timeLabel),
    // „тиква“ е продукт, „зеленчуков“ – не: отделните имена идват от продуктите за купуване
    vocab: makeVocab(index, kitchen.products.map((p) => p.n).concat(kitchen.names.filter((n) => /^\p{L}+$/u.test(n))), kitchen.recipes.map((r) => r.n)),
  })).catch((e) => { pending = null; throw e; }));
}
