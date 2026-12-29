// Съпоставка на съставка с запис в USDA (F05): map.json (кой продукт, какви мерки) и foods.json (числата).
// Само по изброени имена: непознато име остава „без данни“, вместо да се предположи. Чиста логика – данните се подават отвън.
import { canonUnit } from '../kitchen/units.ts';
import { cleanName, productOf } from '../shopping/needs.ts';
import type { Flag, Line, Per100 } from './engine.ts';

export interface MapEntry {
  key: string; names: string[]; fdc: number; state: 'raw' | 'dry' | 'canned' | 'as-sold';
  units?: Record<string, string>; // мярка → име на порцията в USDA (p в foods.json)
  need?: string; not_raw?: string; need_unit?: string; need_not?: string;
  no_sodium?: boolean; minor?: boolean; stock?: boolean; alcohol?: boolean; note?: string;
  checked: false | { by: string; on: string };
}
export interface FoodMap { minor: string[]; foods: MapEntry[] }
export interface Food { d: string; s: string; n: Per100; p: Record<string, number> }
export interface Foods { sources: { id: string; name: string; version: string; retrieved: string; license: string; url: string }[]; foods: Record<string, Food> }
/** Съставка на български: n – име, a – количество за порциите в рецептата, u – мярка, o – уточнение, group – подзаглавие */
export interface Input { i: number; n: string; a?: number; u?: string; o?: string; group?: string }

/** Мл в една обемна порция на USDA */
const VOLUME: [RegExp, number][] = [[/^cup/, 236.588], [/^fl oz/, 29.5735], [/^(?:tbsp|tablespoon)/, 14.7868], [/^tsp/, 4.92892]];
const WATER = /^\s*(?:(?:до(?:\s+\d+\s*(?:мл|л|г))?|допълнителна|питейна|газирана|студена|гореща|топла|прясна|ледена|ледено|вряща)\s+)*(?:вода|лед)(?:\s+за\s.*)?\s*(?:[,(].*)?$/i;
// пособия и собственият сок на вече сметнати продукти – не са нов продукт
const NOT_FOOD = /^\s*(?:хартия за печене|алуминиево фолио|(?:(?:\d+(?:[.,]\d+)?\s*)?[mм]\s+)?(?:памучен\s+)?кухненски канап|(?:подходящ[аи]\s+)?(?:плоска\s+)?пластина за|чисти\s.*съдове)/i;
const OWN_JUICE = /^\s*(?:до\s+(?:\d+\s*(?:мл|л|г)\s+)?)?(?:(?:прецеден[аи]?|обезмаслени|запазена?|месни|и)\s+)*(?:сок(?:ът|ове(?:те)?)?|течност(?:та)?)\s+от\s+(?:печенето|варенето|задушаването|хидратирането)(?=$|[\s,])/i;
const HEADING = /^\s*за .*:\s*$/i;
const STATE = /сварен|сготвен|варен[аио]?(?![а-я])|консерв|сушен|пушен/i;
const FRY = /за (?:дълбоко )?пържене|за фритюрник|за изпържване/i;
const BRINE = /саламур|за вода|за варене|за сварян|за осоляван|осоляване|за солене/i;
// „Кипнете 4 l вода и добавете 24 g сол“ – повечето от тази сол остава във водата
const SALTED_WATER = /(?:\d\s?(?:l|л)|\d{4}\s?(?:ml|мл)|тенджера)\s+вода[^.]{0,30}?\d+\s?(?:g|г)\s+сол/i;
const FAT = /^(?:oil|olive-oil|lard|butter|ghee|sesame-oil|coconut-oil|x:(?:маз|гъша|патешка|растителна).*)$/;
const one = (s: string) => Number(s.replace(',', '.'));

/** Тегло, посочено в самия ред: „по около 200 г“ (на брой) или „общо около 750 г“ (общо) */
function statedGrams(text: string, a: number): number | undefined {
  const each = /(?:^|\s)по (?:около |приблизително )?(\d+(?:[.,]\d+)?)\s*(кг|kg|г|g)(?![а-яa-z])/i.exec(text);
  if (each) return a * one(each[1]) * (/к|k/i.test(each[2]) ? 1000 : 1);
  const all = /общо (?:около |приблизително )?(\d+(?:[.,]\d+)?)\s*(кг|kg|г|g)(?![а-яa-z])|(\d+(?:[.,]\d+)?)\s*(кг|kg|г|g)\s+общо/i.exec(text);
  if (!all && a === 1) { const whole = /(?:^|[,(]\s*)около (\d+(?:[.,]\d+)?)\s*(кг|kg|г|g)(?![а-яa-z])/i.exec(text); if (whole) return one(whole[1]) * (/к|k/i.test(whole[2]) ? 1000 : 1); }
  return all ? one(all[1] ?? all[3]) * (/к|k/i.test(all[2] ?? all[4]) ? 1000 : 1) : undefined;
}

/** „2 домата, или 200 г консервирани“ – смята се продуктът на реда, не другата възможност в уточнението */
const first = (raw: string) => raw.replace(/([,(])\s*или\s.*$/i, '');

export function findEntry(map: FoodMap, key: string, name: string, raw: string, unit: string | undefined): MapEntry | undefined {
  const clean = cleanName(name), low = first(raw).toLowerCase();
  return map.foods.find((e) => {
    if (e.key !== key || !e.names.includes(clean)) return false;
    if (e.need && !new RegExp(e.need, 'i').test(low)) return false;
    if ((e.not_raw && new RegExp(e.not_raw, 'i').test(low)) || (e.need_not && new RegExp(e.need_not, 'i').test(low))) return false;
    if (e.need_unit && !new RegExp(`^(?:${e.need_unit})$`).test(unit ?? '')) return false;
    // състояние, изписано встрани от името („нахут, сварен“), не се прикрива
    return !(STATE.test(low) && !STATE.test(clean) && e.state !== 'canned');
  });
}

/** Грамове по мярката на реда; undefined – USDA не дава тегло за тази мярка */
export function gramsOf(e: MapEntry, food: Food, a: number, unit: string, k: number): number | undefined {
  if (unit === 'g') return a * k;
  const portion = (name: string | undefined) => (name === undefined ? undefined : food.p[name]);
  const density = () => { const name = e.units?.ml, g = portion(name), v = VOLUME.find(([r]) => r.test(name ?? ''))?.[1]; return g && v ? g / v : undefined; };
  if (unit === 'ml') { const d = density(); return d ? a * k * d : undefined; }
  const direct = portion(e.units?.[unit]);
  if (direct && !/^fl oz/.test(e.units![unit])) return a * direct;
  if (unit === 'tbsp' || unit === 'tsp') { const d = density(); return d ? a * (unit === 'tbsp' ? 15 : 5) * d : undefined; }
  return undefined;
}

/** Ред от рецептата → ред за сбора. null – вода, лед, подзаглавие. display – името на езика на страницата. */
export function matchLine(map: FoodMap, data: Foods, x: Input, display: string, ctx: { steps?: string; portions: number }): Line | null {
  const name = x.n;
  if (HEADING.test(name) || WATER.test(name) || NOT_FOOD.test(name) || OWN_JUICE.test(name)) return null;
  const p = productOf(name);
  if (!p) return null;
  const [unit, k] = canonUnit(x.u) ?? [undefined, 1];
  const raw = [name, x.o].filter(Boolean).join(', '), where = `${raw} ${x.group ?? ''}`;
  const has = x.a !== undefined && x.a > 0;
  const e = findEntry(map, p.key, name, raw, unit);
  const salt = p.key === 'salt' || /(?:^|[\s,])сол(?=$|[\s,])/i.test(name);
  const stated = has ? statedGrams(raw, x.a!) : undefined;
  let g: number | null = null;
  if (e && has && unit) g = gramsOf(e, data.foods[e.fdc], x.a!, unit, k) ?? (unit === 'pcs' ? stated : undefined) ?? null;
  const est = g !== null ? undefined : has ? (unit === 'g' || unit === 'ml' ? x.a! * k : unit === 'tbsp' ? x.a! * 15 : unit === 'tsp' ? x.a! * 5 : stated) : undefined;
  // само настъргана кора от цитрус: няколко грама, като подправка
  const zest = g === null && est === undefined && /^(?:lemon|orange|lime)$/.test(p.key) && /кор[аи]/i.test(raw) && !/сок/i.test(raw);
  const flags: Flag[] = [];
  if (FAT.test(p.key) && (FRY.test(where) || (/^(?:oil|lard|olive-oil)$/.test(p.key) && (g ?? est ?? 0) >= (p.key === 'olive-oil' ? 400 : 200) && /пърж|отце[дж]|конфи/i.test(ctx.steps ?? '')))) flags.push('frying');
  if (salt && (BRINE.test(where) || SALTED_WATER.test(ctx.steps ?? '') || (g ?? est ?? 0) / ctx.portions > 6)) flags.push('brine');
  if (/марина/i.test(where)) flags.push('marinade');
  if (/за сервиране|за поднасяне|по желание|за гарнитура|за декорация|за поръсване|за украса|за намазване/i.test(where)) flags.push('serve');
  if (g === null && /(?:^|\s)кост(?:и|та|ите)?(?=$|[\s,)])/i.test(raw.replace(/без (?:кожа и )?кост(?:и)?/gi, ''))) flags.push('bones');
  if (e?.stock) flags.push('stock');
  if (e?.no_sodium) flags.push('broth');
  if (e?.alcohol) flags.push('alcohol');
  return {
    i: x.i, n: display, g, ...(g !== null ? { f: e!.fdc } : { why: !has ? 'noamount' : !e ? 'nofood' : 'nounit' }), ...(est !== undefined ? { est } : {}),
    ...(g !== null && e!.no_sodium ? { nosodium: 1 as const } : {}), ...(e?.minor || zest || map.minor.includes(p.key) ? { minor: 1 as const } : {}), ...(salt ? { salt: 1 as const } : {}), ...(flags.length ? { flags } : {}),
  };
}
