// Страници за продукти и техники: кои съществуват на дадения език и какво има в тях (по веднъж за всеки език при сглобяването)
import { getRecipes, type Recipe } from '../recipes';
import { productOf } from '../shopping/needs';
import { href, termLabel, type Locale } from '../../i18n';
import { factsFor, usesOf, type Data, type Facts, type Row, type Use } from './facts';
import { PRODUCTS, TECHNIQUES, type Subject } from './registry';

export type GuideKind = 'product' | 'technique';
export interface Guide { kind: GuideKind; key: string; slug: string; url: string; name: string; facts: Facts; recipes: Recipe[]; subject: Subject }
export const routeOf = (kind: GuideKind) => (kind === 'product' ? 'products' : 'techniques') as 'products' | 'techniques';
export interface Guides { list: Record<GuideKind, Guide[]>; get(kind: GuideKind, key: string): Guide | undefined; uses: Map<string, Use[]> }

const cache = new Map<Locale, Promise<Guides>>();
export const getGuides = (locale: Locale) => { if (!cache.has(locale)) cache.set(locale, build(locale)); return cache.get(locale)!; };

async function build(locale: Locale): Promise<Guides> {
  const recipes = await getRecipes(locale), byId = new Map(recipes.map((r) => [r.id, r]));
  const rows = recipes.map((r): Row => ({ id: r.id, bg: r.bg as Data, data: r.data as Data })), uses = new Map(rows.map((r) => [r.id, usesOf(r.bg)]));
  const pantry = new Set(recipes.flatMap((r) => r.bg.ingredients.flatMap((g) => g.items.map((i) => productOf(typeof i === 'string' ? i : i.name)))).filter((p) => p?.pantry).map((p) => p!.key));
  const make = (kind: GuideKind, subjects: Subject[]) => subjects.flatMap((subject): Guide[] => {
    const facts = factsFor(subject, kind, rows, uses, pantry); if (!facts) return [];
    const slug = subject[locale], name = subject.name?.[locale] ?? termLabel(locale, 'method', subject.key) ?? subject.key;
    return [{ kind, key: subject.key, slug, url: href(locale, routeOf(kind), slug), name, facts, subject, recipes: facts.rows.map((r) => byId.get(r.id)!) }];
  }).sort((a, b) => a.name.localeCompare(b.name, locale));
  const list = { product: make('product', PRODUCTS), technique: make('technique', TECHNIQUES) };
  return { list, uses, get: (kind, key) => list[kind].find((g) => g.key === key) };
}

/** Кои рецепти се показват с картички: първо онези, в чието заглавие е продуктът или техниката; останалите – в реда на каталога */
export const shown = (g: Guide, limit = 12) => { const hit = (r: Recipe) => (g.subject.stem.test(r.bg.title) ? 0 : 1); return [...g.recipes].sort((a, b) => hit(a) - hit(b)).slice(0, limit); };

/** За страницата на рецептата: нейните продукти и техники, за които има страница */
export async function guidesOf(recipe: Recipe, locale: Locale) {
  const g = await getGuides(locale), title = recipe.bg.title;
  const products = (g.uses.get(recipe.id) ?? []).flatMap((u) => g.get('product', u.key) ?? []);
  const named = (x: Guide) => (x.subject.stem.test(title) ? 0 : 1);
  return { products: products.sort((a, b) => named(a) - named(b)).slice(0, 8), techniques: recipe.bg.method.flatMap((m) => g.get('technique', m) ?? []) };
}
