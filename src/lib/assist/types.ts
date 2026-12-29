// Помощник в рецептата (F07): видовете. Отговорът е от три отделни части – от рецептата, сметнато и предложения извън нея.
import type { Ing } from '../../i18n/ingredients.ts';
import type { ActiveSwap } from '../swap/index.ts';

export type Lang = 'bg' | 'en';
/** Полетата на рецептата извън стъпките и продуктите */
export const PARTS = ['about', 'mise', 'technique', 'temperature', 'balance', 'tips', 'mistakes', 'swaps', 'plating', 'serving', 'storage', 'note'] as const;
export type PartKey = (typeof PARTS)[number];
export interface StepText { title: string; text: string; why: string; cue: string; avoid: string; time: number }
/** Дословен ред от друга рецепта, показан и в страницата на техниката (F16) */
export interface TechQuote { text: string; name: string; url: string }
export interface Tech { key: string; name: string; url?: string; quotes?: TechQuote[] }

/** Това, което страницата няма другаде като данни. Редът на rows е редът на продуктите. */
export interface AssistPage {
  /** отпечатък на всичко, което помощникът вижда; сървърът сверява по него, че чете същия текст */
  v: string;
  parts: [PartKey, string[]][];
  times: { prep: string; cook: string; rest?: string; total: string };
  /** алергените, посочени в рецептата, и разпознатите по съставките, които не са посочени – на езика на страницата */
  al: string[]; may: string[];
  /** рецепта с птиче месо или кайма, в която няма вътрешна температура или ясен признак за готовност */
  core?: 'poultry' | 'mince';
  /** по продукт: как се нарича в стъпките и кои понятия от търсенето покрива */
  rows: { w: string; c: string[]; /** понятия, които са само в състава му или са възможни („пилешки бульон“ не е месо) */ m?: string[] }[];
  /** техниките на рецептата; след тях – останалите */
  tech: Tech[]; own: number;
}
export interface SwapOpt { id: string; to: { key: string; bg: string; en: string }; al: string[]; may?: string[]; st: 'checked' | 'recipe' | 'suggestion'; q?: { a: number; u: string; eu: string }; share?: number; text?: string; notes?: [string, string][] }
export interface SwapRow { i: number; key: string; steps?: number[]; opts?: SwapOpt[]; not?: { n: string; why: string }[] }
export interface SwapInfo { rows: SwapRow[]; labels: Record<string, string> }

export interface State { /** от 0; null – готвенето не е започнато */ step: number | null; servings: number; base: number; swaps: readonly ActiveSwap[] }
export interface Ctx { l: Lang; page: AssistPage; steps: readonly StepText[]; ings: readonly Ing[]; swap: SwapInfo; state: State }

export type Ref = { k: 'step'; n: number } | { k: 'row'; i: number } | { k: 'part'; p: PartKey | 'allergens' } | { k: 'link'; url: string; name: string };
export interface Part { text: string; ref?: Ref }
export const INTENTS = ['technique', 'next', 'swap', 'quantity', 'step', 'time', 'done', 'heat', 'nutrition', 'cost', 'product', 'define', 'search'] as const;
export type Intent = (typeof INTENTS)[number];
/** Въпросът: свободен текст или бутон (тогава намерението и продуктът са известни) */
export interface Ask { text: string; intent?: Intent; row?: number; servings?: number; tech?: string }
export interface Choice { label: string; ask: Ask }
export interface Answer {
  /** rules – по правила; search – намерено в текста; none – няма го в рецептата */
  tag: 'rules' | 'search' | 'none';
  intent: Intent;
  risks: string[];
  lead: string;
  facts: Part[]; calc: Part[]; suggestions: Part[];
  /** предупреждения – показват се преди всичко останало */
  warn: string[];
  notes: string[];
  choices: Choice[];
}
