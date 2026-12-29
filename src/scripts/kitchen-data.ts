// Зарежда индекса за личните функции веднъж на страница, при първа нужда. Без връзка: грешка към извикалия, който показва съобщение и „Опитай пак“.
import { locale } from '../i18n/client';
import type { KitchenIndex, KitchenRecipe } from '../lib/kitchen/index-build';
export type { KitchenIndex, KitchenRecipe, KitchenLine, KitchenProduct } from '../lib/kitchen/index-build';

let pending: Promise<KitchenIndex> | null = null;
export function loadKitchen(): Promise<KitchenIndex> {
  return (pending ??= fetch(`/${locale}/kitchen.json`).then(async (r) => {
    if (!r.ok) throw new Error(`kitchen.json: ${r.status}`);
    const v = (await r.json()) as KitchenIndex;
    if (v.v !== 1 || !Array.isArray(v.recipes)) throw new Error('kitchen.json: непознат вид');
    return v;
  }).catch((e) => { pending = null; throw e; }));
}
export const byId = (k: KitchenIndex) => new Map<string, KitchenRecipe>(k.recipes.map((r) => [r.i, r]));
