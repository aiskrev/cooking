// Записи в браузъра за личните функции (готвене, налични продукти, меню, дневник…). Един начин за четене и запис:
//   • името е от списъка в src/lib/consent/inventory.ts (тестът сравнява всяко keepSet с него);
//   • без достъп до хранилището (частен режим, пълно място) стойността остава в паметта на страницата и функцията работи,
//     а keepSet връща false, за да може страницата да го каже;
//   • повредена стойност се чете като липсваща – страницата не спира.
const memory = new Map<string, string>();
const full = (name: string, sub?: string) => (sub === undefined ? name : `${name}:${sub}`);
/** За кода, който следи промените в същия раздел (синхронизацията); събитието „storage“ стига само до другите */
const told = (name: string) => { if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('keep:change', { detail: name })); };

export function keepGet<T = unknown>(name: string, sub?: string): T | undefined {
  const k = full(name, sub);
  let raw: string | null | undefined;
  try { raw = localStorage.getItem(k); } catch { /* без съхранение */ }
  raw = memory.get(k) ?? raw;
  if (raw === null || raw === undefined) return undefined;
  try { return JSON.parse(raw) as T; } catch { return undefined; }
}

/** Непрочетеният низ – за да се отличи повреден запис от липсващ */
export function keepRaw(name: string): string | undefined {
  let raw: string | null | undefined;
  try { raw = localStorage.getItem(name); } catch { /* без съхранение */ }
  return memory.get(name) ?? raw ?? undefined;
}

/** true – записано е в браузъра; false – само до затваряне на страницата */
export function keepSet(name: string, sub: string | undefined, value: unknown): boolean {
  const k = full(name, sub), raw = JSON.stringify(value);
  try { localStorage.setItem(k, raw); memory.delete(k); told(name); return true; } catch { memory.set(k, raw); told(name); return false; }
}

export function keepDel(name: string, sub?: string): void {
  const k = full(name, sub);
  memory.delete(k);
  try { localStorage.removeItem(k); } catch { /* без съхранение */ }
  told(name);
}

/** Всички записи с това име: [подключ, стойност]. За имена от вида „cook-session:<профил>:<рецепта>“. */
export function keepAll<T = unknown>(name: string): [string, T][] {
  const keys = new Set<string>();
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(`${name}:`)) keys.add(k); } } catch { /* */ }
  for (const k of memory.keys()) if (k.startsWith(`${name}:`)) keys.add(k);
  return [...keys].flatMap((k) => { const sub = k.slice(name.length + 1), v = keepGet<T>(name, sub); return v === undefined ? [] : [[sub, v] as [string, T]]; });
}

/** Промяна от друг раздел на същия браузър (sub е undefined за записи без подключ) */
export function onKeepChange(name: string, fn: (sub: string | undefined) => void): void {
  window.addEventListener('storage', (e) => {
    if (e.key === null) fn(undefined);
    else if (e.key === name) fn(undefined);
    else if (e.key.startsWith(`${name}:`)) fn(e.key.slice(name.length + 1));
  });
}
