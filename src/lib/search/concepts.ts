// Продуктите, които търсенето познава като понятия („гъби“ = печурки, манатарки, смръчкули…), и думите, с които се търсят на двата
// езика. Продукт извън списъка се търси по самата дума в съставките (виж vocab.ts). Чиста логика, без браузър и без Astro.
// Как се разпознават понятията в текста на съставките: concept-text.ts (само при сглобяване).

export interface Concept {
  id: string;
  /** име в „с …“ / „без …“ */
  bg: string; en: string;
  /** думите в заявката; „гъб(а|и)“ се разгъва в „гъба“, „гъби“ */
  q: string;
  /** алергените, които стоят зад него: при „без …“ се скрива всяка рецепта, за която има и най-малък знак (allergens.mjs) */
  a?: string[];
  /** фасет „основен продукт“ (discovery.ts) – само за подредбата */
  f?: string;
}
const MEAT = '( месо| месото)';
const adj = (s: string) => `${s}(о|и|а|ото|ите|ата)|${s}(о|ото)${MEAT}`;

export const CONCEPTS: readonly Concept[] = [
  // месо и птици
  { id: 'meat', bg: 'месо', en: 'meat', q: 'мес(о|ото|а)|meat(|s)' },
  { id: 'poultry', bg: 'птиче месо', en: 'poultry', q: 'птиц(а|и)|птиче месо|poultry' },
  { id: 'chicken', bg: 'пиле', en: 'chicken', f: 'chicken', q: `пиле(|то|та|тата)|пилета|${adj('пилешк')}|chicken(|s)` },
  { id: 'turkey', bg: 'пуйка', en: 'turkey', q: `пуйк(а|и|ата|ите)|${adj('пуешк')}|turkey` },
  { id: 'duck', bg: 'патица', en: 'duck', f: 'duck', q: `патиц(а|и|ата|ите)|${adj('патешк')}|duck(|s)` },
  { id: 'goose', bg: 'гъска', en: 'goose', q: 'гъск(а|и|ата)|гъше месо|goose' },
  { id: 'game', bg: 'дивеч', en: 'game', f: 'game', q: `дивеч(|а|ово)|${adj('еленск')}|venison|game meat` },
  { id: 'rabbit', bg: 'заешко', en: 'rabbit', q: `за(ек|ека|йче)|${adj('заешк')}|rabbit` },
  { id: 'pork', bg: 'свинско', en: 'pork', f: 'pork', q: `${adj('свинск')}|прасе(|то|нце)|pork` },
  { id: 'beef', bg: 'телешко', en: 'beef', f: 'beef', q: `${adj('телешк')}|${adj('говежд')}|beef|veal` },
  { id: 'lamb', bg: 'агнешко', en: 'lamb', f: 'lamb', q: `${adj('агнешк')}|агне(|то)|lamb|mutton` },
  { id: 'minced', bg: 'кайма', en: 'minced meat', q: 'кайма(|та)|mince|(minced|ground) (meat|beef|pork)' },
  { id: 'sausage', bg: 'колбаси', en: 'sausages and cured meat', q: 'колбас(|и|ите)|sausage(|s)|charcuterie|cold cuts' },
  // риба и морски дарове
  { id: 'fish', bg: 'риба', en: 'fish', a: ['Риба'], f: 'fish', q: 'риб(а|и|ата|ите)|fish' },
  { id: 'salmon', bg: 'сьомга', en: 'salmon', q: 'сьомг(а|ата)|salmon' },
  { id: 'seafood', bg: 'морски дарове', en: 'seafood', a: ['Ракообразни', 'Мекотели'], f: 'seafood', q: 'морски(|те) дарове(|те)|seafood|shellfish' },
  { id: 'crustaceans', bg: 'ракообразни', en: 'crustaceans', a: ['Ракообразни'], q: 'ракообразни(|те)|crustacean(|s)' },
  { id: 'shrimp', bg: 'скариди', en: 'prawns', a: ['Ракообразни'], q: 'скарид(а|и|ата|ите)|shrimp(|s)|prawn(|s)' },
  { id: 'molluscs', bg: 'мекотели', en: 'molluscs', a: ['Мекотели'], q: 'мекотели(|те)|mollus(cs|ks|c|k)' },
  { id: 'mussels', bg: 'миди', en: 'mussels', a: ['Мекотели'], q: 'мид(а|и|ата|ите)|mussel(|s)|clam(|s)' },
  // яйца и млечни
  { id: 'eggs', bg: 'яйца', en: 'eggs', a: ['Яйца'], q: 'яйц(е|а|ето|ата)|egg(|s)' },
  { id: 'dairy', bg: 'мляко и млечни продукти', en: 'milk and dairy', a: ['Мляко и млечни продукти'], q: 'мляко(|то)|прясно мляко|млечн(и|о|а)|млечни(|те) продукти|лактоза(|та)|milk|dairy(| products)|lactose' },
  { id: 'butter', bg: 'масло', en: 'butter', q: '(|краве )масло(|то)|butter' },
  { id: 'cream', bg: 'сметана', en: 'cream', q: 'сметана(|та)|cream' },
  { id: 'cheese', bg: 'сирене', en: 'cheese', f: 'cheese', q: 'сирен(е|ето|а|ата)|cheese(|s)' },
  { id: 'yogurt', bg: 'кисело мляко', en: 'yogurt', q: 'кисело(|то) мляко|yogurt|yoghurt' },
  // зърнени, ядки и други алергени
  { id: 'gluten', bg: 'глутен', en: 'gluten', a: ['Глутен'], q: 'глутен(|а|ът)|gluten' },
  { id: 'flour', bg: 'брашно', en: 'flour', q: 'брашн(о|ото|а)|flour' },
  { id: 'nuts', bg: 'ядки', en: 'nuts', a: ['Ядки', 'Фъстъци'], q: 'ядк(и|ите|а)|(|tree )nut(|s)' }, // „ядки“ за много хора включва и фъстъците
  { id: 'peanuts', bg: 'фъстъци', en: 'peanuts', a: ['Фъстъци'], q: 'фъстъ(к|ци|ците)|peanut(|s)' },
  { id: 'walnuts', bg: 'орехи', en: 'walnuts', q: 'орех(|и|ите|а)|орехови ядки|walnut(|s)' },
  { id: 'almonds', bg: 'бадеми', en: 'almonds', q: 'бадем(|и|ите)|almond(|s)' },
  { id: 'hazelnuts', bg: 'лешници', en: 'hazelnuts', q: 'лешни(к|ци|ците)|hazelnut(|s)' },
  { id: 'sesame', bg: 'сусам', en: 'sesame', a: ['Сусам'], q: 'сусам(|а|ът)|тахан(|а)|sesame|tahini' },
  { id: 'soy', bg: 'соя', en: 'soy', a: ['Соя'], q: 'соя(|та)|soy|soya|soy products' },
  { id: 'celery', bg: 'целина', en: 'celery', a: ['Целина'], q: 'целина(|та)|celery|celeriac' },
  { id: 'mustard', bg: 'горчица', en: 'mustard', a: ['Горчица'], q: 'горчица(|та)|mustard' },
  { id: 'sulphites', bg: 'сулфити', en: 'sulphites', a: ['Сулфити (вино)'], q: 'сулфити(|те)|sulphite(|s)|sulfite(|s)' },
  // вино и алкохол
  { id: 'wine', bg: 'вино', en: 'wine', q: 'вин(о|ото|а)|wine(|s)' },
  { id: 'alcohol', bg: 'алкохол', en: 'alcohol', q: 'алкохол(|а|ът)|alcohol' },
  // зеленчуци, гъби, зърнени
  { id: 'mushrooms', bg: 'гъби', en: 'mushrooms', f: 'mushrooms', q: 'гъб(а|и|ата|ите|ички|ичките)|mushroom(|s)' },
  { id: 'onion', bg: 'лук', en: 'onion', q: 'лук(|а|ът)|кромид(| лук)|onion(|s)' },
  { id: 'garlic', bg: 'чесън', en: 'garlic', q: 'чесън(|а|ът)|garlic' },
  { id: 'chili', bg: 'люто', en: 'chilli', q: 'лют(о|а|и|ото|ите)|люти(|те) чушки|лютив(о|а|и)|пикантн(о|а|и)|чили|spicy|chill(i|ies)|chili(|es|s)' },
  { id: 'peppers', bg: 'чушки', en: 'peppers', q: 'чушк(а|и|ата|ите)|пиперки|(|bell |sweet )peppers|bell pepper' },
  { id: 'tomato', bg: 'домати', en: 'tomatoes', q: 'домат(|и|а|ите|ът)|tomato(|es)' },
  { id: 'potato', bg: 'картофи', en: 'potatoes', q: 'картоф(|и|а|ите)|potato(|es)' },
  { id: 'cabbage', bg: 'зеле', en: 'cabbage', q: 'зеле(|то)|cabbage(|s)' },
  { id: 'rice', bg: 'ориз', en: 'rice', q: 'ориз(|а|ът)|rice' },
  { id: 'pasta', bg: 'паста', en: 'pasta', q: 'паста(|та)|макарони(|те)|нудли(|те)|pasta|noodle(|s)|macaroni' },
  { id: 'beans', bg: 'боб', en: 'beans', q: 'боб(|а|ът)|фасул(|а)|bean(|s)' },
  { id: 'corn', bg: 'царевица', en: 'corn', q: 'царевица(|та)|corn|sweetcorn' },
  { id: 'olives', bg: 'маслини', en: 'olives', q: 'маслин(а|и|ите)|olives' },
  { id: 'coriander', bg: 'кориандър', en: 'coriander', q: 'кориандър(|а)|cilantro|coriander' },
  { id: 'vegetables', bg: 'зеленчуци', en: 'vegetables', f: 'vegetables', q: 'зеленчу(ци|ците|к)|vegetable(|s)|veggies' },
  // сладки
  { id: 'sugar', bg: 'захар', en: 'sugar', q: 'захар(|та)|sugar' },
  { id: 'honey', bg: 'мед', en: 'honey', q: 'мед(|а|ът)|honey' },
  { id: 'chocolate', bg: 'шоколад', en: 'chocolate', f: 'chocolate', q: 'шоколад(|а|ът)|chocolate' },
  { id: 'coconut', bg: 'кокос', en: 'coconut', q: 'кокос(|а|ът)|coconut(|s)' },
  { id: 'gelatine', bg: 'желатин', en: 'gelatine', q: 'желатин(|а|ът)|gelatin(|e)' },
];
export const conceptById: ReadonlyMap<string, Concept> = new Map(CONCEPTS.map((c) => [c.id, c]));

/** „гъб(а|и) (|те)“ → всички форми. Само едно ниво скоби; „|“ извън тях разделя отделни изрази. */
export function expand(pattern: string): string[] {
  const parts: string[] = []; let depth = 0, cur = '';
  for (const ch of pattern) { if (ch === '(') depth++; else if (ch === ')') depth--; if (ch === '|' && !depth) { parts.push(cur); cur = ''; } else cur += ch; }
  parts.push(cur);
  const one = (s: string): string[] => { const m = /\(([^()]*)\)/.exec(s); return m ? m[1].split('|').flatMap((x) => one(s.slice(0, m.index) + x + s.slice(m.index + m[0].length))) : [s]; };
  return [...new Set(parts.flatMap(one).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean))];
}
