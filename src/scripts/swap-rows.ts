// Редовете със замени от #swap-data във вида, който очакват правилата за избор и проверка (src/lib/swap/index.ts)
import type { ActiveSwap, Option, RowOptions } from '../lib/swap/index';
import { stillValid } from '../lib/swap/index';
import type { PageOption, PageSwaps } from '../lib/swap/view';
export const option = (o: PageOption): Option => ({ id: o.id, to: o.to, state: o.st, al: o.al, maybe: o.may ?? [], q: o.q, share: o.share, notes: {} });
export const rowsOf = (data: PageSwaps, names: (i: number) => { bg: string; en: string }): RowOptions[] =>
  data.rows.map((r) => ({ i: r.i, from: { key: r.key, ...names(r.i) }, steps: { bg: [], en: [] }, al: r.al ?? [], opts: (r.opts ?? []).map(option), not: [] }));
export const validSwaps = (list: readonly ActiveSwap[], rows: readonly RowOptions[]): ActiveSwap[] => stillValid(list, rows).ok;
