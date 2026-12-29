// ГЕНЕРИРАН ФАЙЛ от src/lib/cook/session.ts – не се редактира тук. Обновяване: npm run shared
/** Кратък отпечатък (FNV-1a, 32 бита) – само за сравняване на текст, не за сигурност */
export function mark(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
