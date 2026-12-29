// Запазена рецепта може вече да не е на сайта (спряна от публикуване). Личните страници пазят името и данните ѝ, но не водят към
// липсваща страница. Проверява се само адресът (HEAD), по веднъж на рецепта; без връзка нищо не се променя.
import { tc } from '../i18n/client';

const seen = new Map<string, Promise<boolean>>();
export function isGone(url: string): Promise<boolean> {
  const path = new URL(url, location.href).pathname;
  let p = seen.get(path);
  if (!p) { p = fetch(path, { method: 'HEAD' }).then((r) => r.status === 404 || r.status === 410, () => { seen.delete(path); return false; }); seen.set(path, p); }
  return p;
}
/** Името без връзка, с кратка бележка */
export function goneTitle(text: string): HTMLSpanElement {
  const s = document.createElement('span'), note = document.createElement('small');
  note.className = 'muted'; note.textContent = ` (${tc('recipe.gone')})`; s.append(text, note); return s;
}
export function unlinkGone(root: ParentNode, selector: string): void {
  root.querySelectorAll<HTMLAnchorElement>(selector).forEach((a) => void isGone(a.href).then((gone) => { if (gone && a.isConnected) a.replaceWith(goneTitle(a.textContent ?? '')); }));
}
