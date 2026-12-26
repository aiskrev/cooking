// „Отмени“ в списъка за пазаруване: връща само това, което действието е променило, върху най-новото състояние – ако междувременно
// друг раздел е добавил нещо, то остава. Чиста логика: tests/shopping-combine.test.mjs.
import { idOf, type Edit, type Entry, type Extra, type Manual } from './merge.ts';
export interface ListState { entries: Entry[]; checked: Set<string>; extra: Extra }

const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
const marksOf = (s: ListState, id: string) => [...s.checked].filter((k) => k.startsWith(`${id}::`));
function back<T extends Manual | Edit>(now: number, cur: Record<string, T>, before: Record<string, T>, after: Record<string, T>, gone: T): Record<string, T> {
  const out = { ...cur };
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) if (differs(before[k], after[k])) out[k] = { ...(before[k] ?? gone), at: now };
  return out;
}
export function revert(s: ListState, before: ListState, after: ListState, now: number): ListState {
  const A = new Map(after.entries.map((e) => [idOf(e), e])), B = new Map(before.entries.map((e) => [idOf(e), e]));
  const touched = [...new Set([...A.keys(), ...B.keys()])].filter((id) => differs(A.get(id), B.get(id)) || differs(marksOf(before, id), marksOf(after, id)));
  let entries = s.entries.filter((e) => !(touched.includes(idOf(e)) && !B.has(idOf(e)))).map((e) => (touched.includes(idOf(e)) ? { ...B.get(idOf(e))!, at: now } : e));
  before.entries.forEach((e, i) => { const id = idOf(e); if (touched.includes(id) && !entries.some((x) => idOf(x) === id)) entries = [...entries.slice(0, i), { ...e, at: now }, ...entries.slice(i)]; });
  const checked = new Set([...s.checked].filter((k) => !touched.some((id) => k.startsWith(`${id}::`))));
  for (const id of touched) if (B.has(id)) for (const k of marksOf(before, id)) checked.add(k);
  return { entries, checked, extra: { v: 1, m: back(now, s.extra.m, before.extra.m, after.extra.m, { x: 1, at: now }), e: back(now, s.extra.e, before.extra.e, after.extra.e, { at: now }) } };
}
