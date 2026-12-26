// Автоматичен подбор: попълва само празните позиции. Чиста логика; при едно и също семе резултатът е един и същ.
// Изключените продукти и режимът на хранене не се разхлабват: рецепта, за която не е сигурно, че ги спазва, не влиза.
// Видът на храненето идва само от истинските категории и етикети на рецептата (f.dish).
import { keyOf, parseKey, people, type Meal, type Menu } from './model.ts';

export const MEAL_DISH: Record<Exclude<Meal, 'extra'>, readonly string[]> = { breakfast: ['breakfast'], lunch: ['mains', 'soups'], dinner: ['mains', 'soups'] };
export const EXTRA_DISH = ['desserts', 'salads', 'starters', 'soups', 'sides', 'pastry'] as const;
export interface Cand { id: string; dish: readonly string[]; minutes: number }
/** Условието, след което не остава нищо */
export type Stage = 'type' | 'exclude' | 'conditions' | 'time' | 'pantry' | 'repeat' | 'budget';
export interface Rules {
  recipes: readonly Cand[];
  safe?: ReadonlySet<string>; // спазват сигурно „без …“ и режима на хранене
  wanted?: ReadonlySet<string>; // отговарят и на останалите условия от текста
  maxMinutes?: number;
  pantry?: ReadonlySet<string>; // могат да се сготвят с наличното
  /** fits: рецептата, добавена към вече избраните, се побира в бюджета */
  fits?: (id: string, portions: number, chosen: readonly { id: string; portions: number }[]) => Promise<boolean>;
}
export interface Failure { key: string; stage: Stage }
export interface Generated { menu: Menu; filled: string[]; failed: Failure[] }

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = <T>(list: readonly T[], rng: () => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Кандидатите за вид ястие и кое условие ги изчерпва */
export function candidates(rules: Rules, dish: readonly string[], used: ReadonlySet<string>): { list: Cand[]; stage?: Stage } {
  let list = rules.recipes.filter((r) => r.dish.some((d) => dish.includes(d)));
  const steps: [Stage, (r: Cand) => boolean][] = [
    ['exclude', (r) => !rules.safe || rules.safe.has(r.id)],
    ['conditions', (r) => !rules.wanted || rules.wanted.has(r.id)],
    ['time', (r) => !rules.maxMinutes || (r.minutes > 0 && r.minutes <= rules.maxMinutes)],
    ['pantry', (r) => !rules.pantry || rules.pantry.has(r.id)],
    ['repeat', (r) => !used.has(r.id)],
  ];
  if (!list.length) return { list, stage: 'type' };
  for (const [stage, keep] of steps) { list = list.filter(keep); if (!list.length) return { list, stage }; }
  return { list };
}
/** Колко рецепти най-много се проверяват за бюджета на една позиция */
export const BUDGET_TRIES = 60;

export async function generate(menu: Menu, dates: readonly string[], meals: readonly Meal[], extraDish: string, rules: Rules, seed: number): Promise<Generated> {
  const rng = mulberry32(seed), slots = { ...menu.slots }, filled: string[] = [], failed: Failure[] = [];
  const used = new Set(dates.flatMap((d) => Object.entries(slots).filter(([k]) => k.startsWith(`${d}.`)).map(([, v]) => v.r)));
  const chosen = dates.flatMap((d) => Object.entries(slots).filter(([k, v]) => k.startsWith(`${d}.`) && !v.from).map(([, v]) => ({ id: v.r, portions: v.n })));
  for (const date of dates) for (const meal of meals) {
    const key = keyOf(date, meal);
    if (slots[key]) continue;
    const found = candidates(rules, meal === 'extra' ? [extraDish] : MEAL_DISH[meal], used);
    if (found.stage) { failed.push({ key, stage: found.stage }); continue; }
    const portions = people(menu.people[parseKey(key)!.meal]);
    let pick: Cand | undefined, tries = 0;
    for (const c of shuffle(found.list, rng)) {
      if (rules.fits && !(await rules.fits(c.id, portions, chosen))) { if (++tries >= BUDGET_TRIES) break; continue; }
      pick = c; break;
    }
    if (!pick) { failed.push({ key, stage: 'budget' }); continue; }
    slots[key] = { r: pick.id, n: portions }; used.add(pick.id); chosen.push({ id: pick.id, portions }); filled.push(key);
  }
  return { menu: { ...menu, slots }, filled, failed };
}

/** Докато подборът тече, човек може да е променил менюто: влиза само избраното за позиция, която и сега е празна, и без повторение на ястие от тези дни */
export function mergeFilled(now: Menu, result: Generated, dates: readonly string[]): { menu: Menu; filled: string[] } {
  const slots = { ...now.slots }, filled: string[] = [];
  const used = new Set(Object.entries(slots).filter(([k]) => dates.includes(k.slice(0, 10))).map(([, v]) => v.r));
  for (const key of result.filled) {
    const v = result.menu.slots[key];
    if (slots[key] || used.has(v.r)) continue;
    slots[key] = v; used.add(v.r); filled.push(key);
  }
  return { menu: { ...now, slots }, filled };
}
