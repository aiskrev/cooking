// Връзки от сайта: https://recipes.ai-commercestudio.com/bg/recepti/<id>/#stapka-3 → рецепта и стъпка.
import { isId, type Locale } from './contract.ts';
export interface RecipeLink { locale: Locale; id: string; step?: number }
export function parseLink(url: string, hosts: readonly string[]): RecipeLink | null {
  const m = /^https:\/\/([^/?#]+)\/(bg\/recepti|en\/recipes)\/([^/?#]+)\/?(?:\?[^#]*)?(?:#(.*))?$/.exec(url);
  if (!m || !hosts.includes(m[1].toLowerCase()) || !isId(m[3])) return null;
  const step = /^stapka-([1-9]\d{0,2})$/.exec(m[4] ?? '');
  return { locale: m[2].startsWith('bg') ? 'bg' : 'en', id: m[3], ...(step ? { step: Number(step[1]) } : {}) };
}
