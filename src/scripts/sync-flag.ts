// F19: включена ли е синхронизацията в този браузър. Само тази малка проверка се зарежда навсякъде; останалото – когато е включена.
// ok: false – последно е било излизане от профила: данните му вече не са в браузъра.
import type { Category } from '../lib/sync/core';
export interface SyncFlag { v: 1; u: number; on: Category[]; ok: boolean }
export function syncFlag(): SyncFlag | null {
  try { const f = JSON.parse(localStorage.getItem('profile-sync') ?? 'null'); return f?.v === 1 && Number.isInteger(f.u) && Array.isArray(f.on) ? f : null; } catch { return null; }
}
export const syncOn = (c: Category): boolean => { const f = syncFlag(); return !!f?.ok && f.on.includes(c); };
