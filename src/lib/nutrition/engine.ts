// Хранителна стойност (F05): сборът. Чиста логика без зависимости – при сглобяване, в браузъра и в тестовете.
//   • редовете идват вече съпоставени (match.ts): грамове за порциите в рецептата и запис в USDA, или причината да ги няма;
//   • липсващо ≠ 0: продукт без стойност за нещо прави сбора за него „няма данни“, а несметнат съществен продукт – цялата оценка ненадеждна;
//   • стойности за 100 г готово ястие не се смятат: крайното тегло не е известно.

/** kcal, белтъчини г, въглехидрати г, мазнини г, фибри г, натрий мг */
export const KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fibre', 'sodium'] as const;
export type Key = (typeof KEYS)[number];
export type Per100 = (number | null)[];
export type Why = 'noamount' | 'nofood' | 'nounit' | 'swap';
export type Flag = 'frying' | 'brine' | 'marinade' | 'stock' | 'broth' | 'bones' | 'alcohol' | 'serve';
export interface Line {
  i: number; n: string;
  g: number | null; // грамове за порциите в рецептата – само когато редът е съпоставен
  f?: number; // fdcId
  why?: Why;
  est?: number; // за несметнат ред: приблизително тегло по самия ред (за преценка дали е съществен)
  minor?: 1; // подправка или билка: в малки количества не променя оценката
  salt?: 1; // редът е сол
  nosodium?: 1; // солта на продукта не е известна (бульон): сборът за сол и натрий е „няма данни“
  flags?: Flag[];
}
export interface Missing { n: string; why: Why; key: boolean } // key – съществен: заради него няма числа
export type Salt = 'full' | 'taste' | 'brine'; // taste – има сол без количество; brine – сол за саламура или вода
export interface Result {
  status: 'ok' | 'unreliable' | 'none';
  total: Record<Key, number | null>; portion: Record<Key, number | null>;
  salt: { total: number | null; portion: number | null; state: Salt };
  missing: Missing[];
  frying: string[]; // мазнина за пържене, заради която няма числа
  flags: Flag[];
  matched: number; lines: number;
}

/** Прагове: несметнат ред е съществен над 10 г на порция; всички несметнати заедно – над 5 % от общото тегло */
export const LIMIT = { perPortion: 10, share: 0.05, frying: 100 };
export const SALT_PER_SODIUM = 2.5;
const empty = (): Record<Key, number | null> => ({ kcal: null, protein: null, carbs: null, fat: null, fibre: null, sodium: null });

/** factor – избраните порции към порциите в рецептата; portions – избраните порции */
export function compute(lines: readonly Line[], foods: Readonly<Record<string, Per100>>, factor: number, portions: number): Result {
  const used = lines.filter((x) => !x.why && x.g !== null && x.f !== undefined && foods[x.f]);
  const out = lines.filter((x) => !used.includes(x));
  const mass = used.reduce((s, x) => s + x.g!, 0) + out.reduce((s, x) => s + (x.est ?? 0), 0);
  // без тегло не може да се каже, че е малко
  const small = out.filter((x) => !x.minor && !x.salt && x.est !== undefined), smallSum = small.reduce((s, x) => s + x.est!, 0);
  const base = factor ? portions / factor : portions;
  const isKey = (x: Line): boolean => {
    if (x.flags?.includes('bones')) return true;
    if (x.minor || x.salt) return false;
    if (x.est === undefined) return !(x.why === 'noamount' && x.flags?.includes('serve'));
    return x.est / base > LIMIT.perPortion || smallSum > LIMIT.share * mass;
  };
  const missing: Missing[] = out.map((x) => ({ n: x.n, why: x.why ?? 'nofood', key: isKey(x) }));
  const frying = lines.filter((x) => x.flags?.includes('frying') && (x.g ?? x.est ?? LIMIT.frying) >= LIMIT.frying).map((x) => x.n);
  const flags = [...new Set(lines.flatMap((x) => x.flags ?? []))].filter((f) => f !== 'serve');
  const state: Salt = lines.some((x) => x.salt && x.flags?.includes('brine')) ? 'brine' : lines.some((x) => x.salt && (x.why || x.g === null)) ? 'taste' : 'full';
  const status = !used.length ? 'none' : missing.some((m) => m.key) || frying.length ? 'unreliable' : 'ok';
  const total = empty(), portion = empty(), salt: Result['salt'] = { total: null, portion: null, state };
  if (status === 'ok') {
    KEYS.forEach((key, k) => {
      const counted = used.filter((x) => !(key === 'sodium' && x.salt && x.flags?.includes('brine')));
      if (counted.some((x) => (foods[x.f!][k] === null || (key === 'sodium' && x.nosodium)) && !x.minor)) return; // „няма данни“, не нула
      total[key] = counted.reduce((s, x) => s + ((foods[x.f!][k] ?? 0) * x.g!) / 100, 0) * factor;
      portion[key] = total[key]! / portions;
    });
    if (state !== 'brine' && total.sodium !== null) { salt.total = (total.sodium * SALT_PER_SODIUM) / 1000; salt.portion = salt.total / portions; }
  }
  return { status, total, portion, salt, missing, frying, flags, matched: used.length, lines: lines.length };
}
