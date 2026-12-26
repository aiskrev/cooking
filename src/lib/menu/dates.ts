// Дати за седмичното меню: само местни календарни дни „ГГГГ-ММ-ДД“. Сметките са в UTC, затова часовият пояс и лятното време не местят деня.
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ms = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const isDay = (s: unknown): s is string => typeof s === 'string' && DAY.test(s) && iso(ms(s)) === s;
/** Днес по часовника на човека (не по UTC: в 00:30 в София вече е новият ден) */
export const today = (now = new Date()): string => iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
export const addDays = (d: string, n: number): string => iso(ms(d) + n * 86_400_000);
export const weekday = (d: string): number => new Date(ms(d)).getUTCDay(); // 0 – неделя
/** Първият ден на седмицата, в която е d, при избран начален ден (по подразбиране понеделник) */
export const weekStart = (d: string, start = 1): string => addDays(d, -((weekday(d) - start + 7) % 7));
export const weekDays = (from: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(from, i));
/** ISO 8601: „2027-W01“. Седмицата е от понеделник и принадлежи на годината на своя четвъртък. */
export function isoWeek(d: string): string {
  const thu = addDays(d, 3 - ((weekday(d) + 6) % 7)), year = thu.slice(0, 4);
  const n = Math.floor((ms(thu) - ms(`${year}-01-01`)) / 604_800_000) + 1;
  return `${year}-W${String(n).padStart(2, '0')}`;
}
export const dateText = (d: string, intl: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }): string =>
  new Intl.DateTimeFormat(intl, { ...o, timeZone: 'UTC' }).format(ms(d));
