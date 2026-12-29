// Мерни единици с общ ключ за двата езика. Събират се само еднакви единици (кг → г и л → мл са точни).
// Лъжици, скилидки, бройки и връзки остават такива: превръщане в грамове е приблизително и е отделна работа (needs.ts, хранителни стойности).
export type UnitKey = 'g' | 'ml' | 'pcs' | 'tbsp' | 'tsp' | 'pinch' | 'clove' | 'sprig' | 'bunch' | 'head' | 'leaf' | 'slice';
type Lang = 'bg' | 'en';

const CANON: Record<string, [UnitKey, number]> = {
  '': ['pcs', 1], 'бр.': ['pcs', 1], 'бр': ['pcs', 1], 'брой': ['pcs', 1], 'броя': ['pcs', 1], pc: ['pcs', 1], pcs: ['pcs', 1],
  'г': ['g', 1], g: ['g', 1], 'кг': ['g', 1000], kg: ['g', 1000], 'мл': ['ml', 1], ml: ['ml', 1], 'л': ['ml', 1000], l: ['ml', 1000],
  'с. л.': ['tbsp', 1], tbsp: ['tbsp', 1], 'ч. л.': ['tsp', 1], tsp: ['tsp', 1], 'щипка': ['pinch', 1], 'щипки': ['pinch', 1], pinch: ['pinch', 1],
  'скилидка': ['clove', 1], 'скилидки': ['clove', 1], clove: ['clove', 1], cloves: ['clove', 1],
  'стрък': ['sprig', 1], 'стръка': ['sprig', 1], 'стръкове': ['sprig', 1], sprig: ['sprig', 1], sprigs: ['sprig', 1],
  'връзка': ['bunch', 1], 'връзки': ['bunch', 1], bunch: ['bunch', 1], bunches: ['bunch', 1], 'глава': ['head', 1], 'глави': ['head', 1], head: ['head', 1], heads: ['head', 1],
  'лист': ['leaf', 1], 'листа': ['leaf', 1], leaf: ['leaf', 1], leaves: ['leaf', 1], 'филия': ['slice', 1], 'филии': ['slice', 1], slice: ['slice', 1], slices: ['slice', 1],
};
/** Общият ключ и множителят; undefined – непозната единица (редът не се събира с други) */
export const canonUnit = (unit: string | undefined): [UnitKey, number] | undefined => CANON[(unit ?? '').trim().toLowerCase()];

// [едно, повече]
const LABEL: Record<Lang, Record<UnitKey, [string, string]>> = {
  bg: { g: ['г', 'г'], ml: ['мл', 'мл'], pcs: ['', ''], tbsp: ['с. л.', 'с. л.'], tsp: ['ч. л.', 'ч. л.'], pinch: ['щипка', 'щипки'], clove: ['скилидка', 'скилидки'], sprig: ['стрък', 'стръка'], bunch: ['връзка', 'връзки'], head: ['глава', 'глави'], leaf: ['лист', 'листа'], slice: ['филия', 'филии'] },
  en: { g: ['g', 'g'], ml: ['ml', 'ml'], pcs: ['', ''], tbsp: ['tbsp', 'tbsp'], tsp: ['tsp', 'tsp'], pinch: ['pinch', 'pinches'], clove: ['clove', 'cloves'], sprig: ['sprig', 'sprigs'], bunch: ['bunch', 'bunches'], head: ['head', 'heads'], leaf: ['leaf', 'leaves'], slice: ['slice', 'slices'] },
};
const FRACTIONS = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']] as const;
const decimal = (l: Lang, n: number, digits: number) => { const s = String(Math.round(n * 10 ** digits) / 10 ** digits); return l === 'bg' ? s.replace('.', ',') : s; };

/** „500 г“, „1,25 л“, „3 скилидки“, „1½ ч. л.“, „7“ (бройки – без единица) */
export function formatQty(l: Lang, n: number, unit: UnitKey): string {
  if (unit === 'g' || unit === 'ml') {
    if (Math.round(n) >= 1000) return `${decimal(l, n / 1000, 2)} ${unit === 'g' ? (l === 'bg' ? 'кг' : 'kg') : l === 'bg' ? 'л' : 'L'}`;
    return `${n > 0 && n < 1 ? decimal(l, n, 1) : Math.round(n)} ${LABEL[l][unit][0]}`;
  }
  const whole = Math.floor(n + 1e-9), rest = n - whole, f = FRACTIONS.find(([v]) => Math.abs(rest - v) < 0.02);
  const amount = f ? `${whole || ''}${f[1]}` : decimal(l, n, 2);
  const u = LABEL[l][unit][n > 1 + 1e-9 ? 1 : 0];
  return u ? `${amount} ${u}` : amount;
}
