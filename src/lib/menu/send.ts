// Менюто към общия списък за пазаруване: всяка позиция е отделна партида „menu:<ISO седмица>:<ден.хранене>“, затова повторното
// изпращане обновява, а не удвоява. Изпраща се наведнъж за всяка ISO седмица, която изгледът засяга (replaceSource).
import { isoWeek } from './dates.ts';
import { cookings, dayMark, type Cooking, type Menu } from './model.ts';

export const batchId = (key: string): string => `menu:${isoWeek(key.slice(0, 10))}:${key}`;
export interface Batch { week: string; items: Cooking[] }
/** listed – партидите, които вече са в списъка: дни от същата ISO седмица извън изгледа остават (с днешните си порции), а не се губят */
export function batches(m: Menu, dates: readonly string[], listed: ReadonlySet<string>): Batch[] {
  const weeks = [...new Set(dates.map(isoWeek))], view = new Set(dates);
  const all = cookings(m, [...new Set(Object.keys(m.slots).map((k) => k.slice(0, 10)))]);
  return weeks.map((week) => ({ week, items: all.filter((c) => isoWeek(c.date) === week && (view.has(c.date) || listed.has(batchId(c.key)))) }));
}
export function markSent(m: Menu, dates: readonly string[]): Menu {
  return { ...m, sent: { ...m.sent, ...Object.fromEntries(dates.map((d) => [d, dayMark(m, d)])) } };
}
