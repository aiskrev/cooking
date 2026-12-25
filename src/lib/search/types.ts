// Общи типове на търсенето на естествен език (F06) и „Изненадай ме“ (F14). Само типове – не тежат на страниците.
import type { Locale } from '../../i18n';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type Diet = 'lenten' | 'vegetarian' | 'vegan';
export interface CuisineName { id: string; bg: string; en: string }

/** /bg/search.json: каквото липсва в kitchen.json – пълният текст на съставките и разпознатите в него понятия */
export interface SearchIndex {
  v: 1; locale: Locale;
  /** понятията в реда, в който са номерирани; различен ред = стар файл */
  c: string[];
  /** различните редове: [текст с бележката, 1 – по желание | 2 – „или“, (номер на понятие × 4 + ниво)…] */
  l: Array<[string, number, ...number[]]>;
  /** етикетите: [име, (номер × 4 + ниво)…] */
  t: Array<[string, ...number[]]>;
  /** начини на готвене: [ключ, име] */
  m: Array<[string, string]>;
  cuisines: CuisineName[];
  /** рецепта → [редове, етикети, начини, понятия от заглавието, стойностите на ръчните филтри: категория, кухня, трудност] */
  r: Record<string, SearchRow>;
}

export type SearchRow = [number[], number[], number[], number[], [string, string, string]];

/** Продукт в заявката: id от concepts.ts или „w:дума“ за продукт, който се търси по самата дума */
export interface Term { id: string; label: string }

/** Условията, по които се проверява рецепта */
export interface Constraints {
  maxMinutes?: number; minMinutes?: number;
  /** „под“/„над“ (без самото число), а не „до“/„поне“ */
  strict?: boolean;
  servings?: number;
  /** всички групи; в групата – поне един */
  include?: Term[][];
  exclude?: Term[];
  cuisine?: string[]; difficulty?: Difficulty[]; method?: string[]; notMethod?: string[]; dish?: string[]; diet?: Diet;
}
