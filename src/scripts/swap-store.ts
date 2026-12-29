// Личните замени (F08): по рецепта и по профил (или „guest“), в браузъра. Рецептата не се променя никъде.
//   activeSwaps(recipeId)     – избраните замени; празно, докато се установи профилът (изчакайте swapsReady или 'recipe:swapped')
//   'recipe:swapped'          – събитие върху document след избор, връщане, вход/изход или промяна от друг раздел; detail { recipeId }
import { readSaved, type ActiveSwap, type Saved } from '../lib/swap/index';
import { getMe, hasSessionHint } from './account';
import { keepDel, keepGet, keepSet, onKeepChange } from './keep';

let owner: string | null = hasSessionHint() ? null : 'guest';
const sub = (id: string) => `${owner}:${id}`;
const tell = (recipeId?: string) => document.dispatchEvent(new CustomEvent('recipe:swapped', { detail: { recipeId } }));

export const activeSwaps = (recipeId: string): ActiveSwap[] => (owner && recipeId ? readSaved(keepGet('recipe-swaps', sub(recipeId))) : []);

/** false – браузърът не позволява запис; замяната важи, докато страницата е отворена */
export function saveSwaps(recipeId: string, items: readonly ActiveSwap[]): boolean {
  let ok = true;
  if (!owner) return false;
  if (items.length) ok = keepSet('recipe-swaps', sub(recipeId), { v: 1, at: Date.now(), items: [...items] } satisfies Saved); else keepDel('recipe-swaps', sub(recipeId));
  tell(recipeId);
  return ok;
}

const setOwner = (id: number | null) => { const next = id === null ? 'guest' : `u${id}`; if (next !== owner) { owner = next; tell(); } };
/** Профилът е известен. При грешка в мрежата се остава при гост – както в режим „готвене“. */
export const swapsReady: Promise<void> = owner ? Promise.resolve() : getMe().then((r) => setOwner(r.user?.id ?? null), () => setOwner(null));
document.addEventListener('account:change', (e) => setOwner((e as CustomEvent<{ id: number } | null>).detail?.id ?? null));
onKeepChange('recipe-swaps', (changed) => { if (changed === undefined) tell(); else if (owner && changed.startsWith(`${owner}:`)) tell(changed.slice(owner.length + 1)); });
