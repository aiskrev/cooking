// „Какво имам в хладилника“: сравнява въведените продукти със съставките на рецептите. Чиста логика – tests/pantry.test.mjs.
// Правилата за съвпадение са същите като в мобилното приложение (apps/mobile/src/core/search.ts), тестът ги сверява с истинските рецепти:
//   • „Имате“ – името е точно същото; „Проверете“ – името съдържа вашата дума или е близък продукт (говеждо и телешко); „Липсва“ – останалото;
//   • въведено е само име, затова никъде не се твърди, че количеството стига.
// Разлики, които сайтът добавя: един продукт, написан по два начина в рецептата („масло“ и „студено масло“), се брои веднъж; подзаглавията не се
// броят; основните продукти, които не се броят, се виждат и могат да се включат.
import type { KitchenIndex, KitchenRecipe } from './index-build.ts';
import { fold, fromLatin, words } from './words.ts';

export type Match = 'yes' | 'maybe' | 'no';
/** Защо е съвпадението: same – същото име; part – съдържа думата; alias – близък продукт */
export interface Why { have: string; how: 'same' | 'part' | 'alias' }
export interface Group { pos: number[]; names: string[]; match: Match; why: Why[] }
export interface Hit { recipe: KitchenRecipe; found: Group[]; unsure: Group[]; missing: Group[]; skipped: string[]; total: number }

function matchWords(a: readonly string[], b: readonly string[]): Match {
  if (!a.length || !b.length) return 'no';
  if (a.join(' ') === b.join(' ')) return 'yes';
  return b.every((w) => w.length >= 3 && a.some((x) => x === w || (w.length >= 4 && x.startsWith(w)))) ? 'maybe' : 'no';
}

/** За всяко име: най-доброто съвпадение и всички причини за него */
export function matchNames(names: readonly string[], have: readonly string[], aliases: readonly string[][] = []): { match: Match; why: Why[] }[] {
  const mine = have.map(words);
  const like = mine.map((w) => (w.length === 1 ? aliases.map((g) => g.map(words)).filter((g) => g.some((x) => x.length === 1 && x[0] === w[0])).flat().filter((x) => x.join(' ') !== w[0]) : []));
  return names.map((name) => {
    const w = words(name), why: Why[] = []; let match: Match = 'no';
    mine.forEach((h, i) => {
      const m = matchWords(w, h);
      if (m === 'yes') { match = 'yes'; why.push({ have: have[i], how: 'same' }); }
      else if (m === 'maybe' || like[i].some((x) => matchWords(w, x) !== 'no')) { if (match === 'no') match = 'maybe'; why.push({ have: have[i], how: m === 'maybe' ? 'part' : 'alias' }); }
    });
    return { match, why };
  });
}

/** Основни продукти, които могат да не се броят. on – така е по подразбиране (както в приложението: вода, сол, черен пипер). */
export const STAPLES = [{ k: 'water', on: true }, { k: 'salt', on: true }, { k: 'black-pepper', on: true }, { k: 'oil', on: false }, { k: 'sugar', on: false }, { k: 'flour', on: false }] as const;
export type Staple = (typeof STAPLES)[number]['k'];
export const DEFAULT_IGNORED: Staple[] = STAPLES.filter((s) => s.on).map((s) => s.k);
// productOf() връща null и за редове, които не са вода („1,2–1,5 кг лук“, „Качествен, напълно сготвен foie gras“), затова се гледа и името
const WATER = /(?:^|\s)(?:вода|водата|лед|ледени кубчета|water|ice)(?=$|[\s,(])/i, NOT_WATER = /кокосова|розова|газирана|coconut|rose|sparkling/i;
const PEPPER = /(?:пипер|pepper)/i, SALT = /(?:^|\s)(?:сол|salt)(?=$|[\s,])/i;
/** „сол и черен пипер“ са два продукта на един ред: не се брои само ако и двата са изключени; „сол, пипер и магданоз“ винаги се брои */
function isIgnored(name: string, product: string | null, ignored: ReadonlySet<string>): boolean {
  if (product === null) return ignored.has('water') && WATER.test(name) && !NOT_WATER.test(name);
  if (SALT.test(name) && PEPPER.test(name)) return !name.includes(',') && ignored.has('salt') && ignored.has('black-pepper');
  return ignored.has(product);
}

export interface Options { ignore?: Iterable<string>; maxMissing?: number; maxMinutes?: number }
export function findRecipes(ix: KitchenIndex, have: readonly string[], o: Options = {}): Hit[] {
  if (!have.length) return [];
  const ignored = new Set(o.ignore ?? DEFAULT_IGNORED), status = matchNames(ix.names, have, ix.aliases), out: Hit[] = [];
  for (const recipe of ix.recipes) {
    if (o.maxMinutes !== undefined && recipe.m > o.maxMinutes) continue;
    const groups: Group[] = [], byId = new Map<number, Group>(), byName = new Map<string, Group>(), skipped = new Set<string>();
    recipe.k.forEach((at, pos) => {
      if (at < 0) return; // подзаглавие
      const name = ix.names[at], line = recipe.l[pos];
      if (isIgnored(name, line ? ix.products[line[0]].k : null, ignored)) { skipped.add(name); return; }
      const s = status[at], id = ix.ids[at], g = byName.get(name) ?? byId.get(id);
      if (!g) { const n = { pos: [pos], names: [name], match: s.match, why: [...s.why] }; groups.push(n); byId.set(id, n); byName.set(name, n); return; }
      g.pos.push(pos); byId.set(id, g); byName.set(name, g);
      if (!g.names.includes(name)) { g.names.push(name); for (const w of s.why) if (!g.why.some((x) => x.have === w.have && x.how === w.how)) g.why.push(w); if (s.match === 'yes' || (s.match === 'maybe' && g.match === 'no')) g.match = s.match; }
    });
    const of = (m: Match) => groups.filter((g) => g.match === m), hit: Hit = { recipe, found: of('yes'), unsure: of('maybe'), missing: of('no'), skipped: [...skipped], total: groups.length };
    if (hit.found.length + hit.unsure.length && (o.maxMissing === undefined || hit.missing.length <= o.maxMissing)) out.push(hit);
  }
  return out.sort((a, b) => a.missing.length - b.missing.length || b.found.length - a.found.length || (a.recipe.n < b.recipe.n ? -1 : 1));
}

export const MAX_ITEMS = 60, MAX_TEXT = 60;
/** Поставен или написан списък: редове, „;“ и „,“ (без десетична запетая), водещи тирета и количества отпадат */
export function splitList(text: string): string[] {
  return text.split(/[;\n\r•]|,(?!\d)/).map((s) => s.replace(/^[\s\-–—*]+/, '').replace(/^(?:\d+(?:[.,]\d+)?[½¼¾⅓⅔]?|[½¼¾⅓⅔])\s*(?:(?:кг|г|гр|мл|л|бр|с\. ?л|ч\. ?л|kg|g|ml|l|tbsp|tsp|pcs)\.?\s+)?(?:(?:скилидк|глав|връзк|стрък|щипк)\S*\s+)?/iu, '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT)).filter(Boolean);
}
/** Добавя без повторения; at – на мястото на поправен продукт */
export function addItems(have: readonly string[], add: readonly string[], at = have.length): string[] {
  const out = [...have], seen = new Set(out.map(fold));
  for (const a of add) { const f = fold(a); if (!f || seen.has(f) || out.length >= MAX_ITEMS) continue; seen.add(f); out.splice(at++, 0, a); }
  return out;
}

const short = (name: string) => name.replace(/\([^)]*\)/g, ' ').replace(/,\s.*$/, '').replace(/\s+/g, ' ').trim();
/** Предложения за автодовършване: имената от рецептите без уточнения, най-използваните първо */
export function suggestions(ix: KitchenIndex): { n: string; f: string; w: number }[] {
  const uses = new Array<number>(ix.names.length).fill(0), by = new Map<string, { n: string; f: string; w: number }>();
  for (const r of ix.recipes) for (const k of new Set(r.k)) if (k >= 0) uses[k]++;
  ix.names.forEach((name, i) => { const n = short(name), f = fold(n); if (!f || n.length > MAX_TEXT || !uses[i]) return; const old = by.get(f); if (old) old.w += uses[i]; else by.set(f, { n, f, w: uses[i] }); });
  return [...by.values()].sort((a, b) => b.w - a.w || (a.f < b.f ? -1 : 1));
}
export function suggest(pool: ReturnType<typeof suggestions>, q: string, have: readonly string[], limit = 8, latin = false): string[] {
  const asked = [...new Set([fold(q), latin ? fold(fromLatin(q.trim())) : ''])].filter(Boolean), seen = new Set(have.map(fold));
  if (!asked.length) return [];
  const rank = (f: string) => (asked.some((a) => f === a) ? 0 : asked.some((a) => f.startsWith(a)) ? 1 : asked.some((a) => f.includes(` ${a}`)) ? 2 : 9);
  return pool.map((p) => ({ p, r: rank(p.f) })).filter((x) => x.r < 9 && !seen.has(x.p.f)).sort((a, b) => a.r - b.r || b.p.w - a.p.w).slice(0, limit).map((x) => x.p.n);
}

/** Продуктите на другия език: името се търси на същото място в същата рецепта. Каквото го няма в рецептите, остава както е написано. */
export function translateItems(items: readonly string[], from: KitchenIndex, to: KitchenIndex): string[] {
  const other = new Map(to.recipes.map((r) => [r.i, r])), out: string[] = [];
  for (const item of items) {
    const f = fold(item), votes = new Map<string, number>(), wanted = new Map<number, number>();
    from.names.forEach((n, i) => { const w = fold(n) === f ? 1000 : fold(short(n)) === f ? 1 : 0; if (w) wanted.set(i, w); });
    if (wanted.size) for (const r of from.recipes) r.k.forEach((k, pos) => { const w = wanted.get(k), x = other.get(r.i)?.k[pos]; if (!w || x === undefined || x < 0) return; const n = short(to.names[x]); votes.set(n, (votes.get(n) ?? 0) + w); });
    out.push([...votes].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? item);
  }
  return addItems([], out);
}
