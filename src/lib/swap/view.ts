// Замените за страницата на рецептата – смятат се при сглобяване от src/lib/swap/swaps.json. В страницата влиза само нужното за нейния език.
import data from './swaps.json';
import { href, termLabel, type Locale } from '../../i18n';
import { getRecipes, type Recipe } from '../recipes';
import { possibleAllergens, ingredientNames } from '../allergens.mjs';
import { NOTES, type Names, type RowOptions, type SwapData } from './index';
import { optionsFor, type Row, type Step } from './rules';

export interface PageOption { id: string; to: RowOptions['from']; al: string[]; may?: string[]; st: 'checked' | 'recipe' | 'suggestion'; q?: { a: number; u: string; eu: string }; share?: number; text?: string; notes?: [string, string][]; src?: { t: string; u: string }; on?: string }
export interface PageRow { i: number; key: string; steps?: number[]; al?: string[]; opts?: PageOption[]; not?: { n: string; why: string }[] }
/** al – алергените на рецептата (посочени и разпознати); names – алергените на езика на страницата */
export interface PageSwaps { rows: PageRow[]; al: string[]; labels: Record<string, string> }

export async function pageSwaps(locale: Locale, recipe: Recipe, other: Recipe | undefined): Promise<PageSwaps> {
  const bg = recipe.bg, en = recipe.locale === 'en' ? recipe.data : other?.data, all = await getRecipes(locale);
  const rows: Row[] = bg.ingredients.flatMap((g, gi) => g.items.map((it, ii) => {
    const e = en?.ingredients[gi]?.items[ii], n = (x: typeof it) => (typeof x === 'string' ? x : x.name);
    return { bg: n(it), en: e ? n(e) : n(it), group: g.title, ...(typeof it === 'string' ? {} : { a: it.amount, u: it.unit }) };
  })).map((r, i) => ({ i, ...r }));
  const steps = { bg: bg.steps as Step[], en: (en?.steps ?? bg.steps) as Step[] };
  const list = optionsFor(data as unknown as SwapData, { id: recipe.id, rows, steps, substitutions: { bg: bg.substitutions, en: en?.substitutions ?? [] } });
  const pick = (n: Names) => n[locale];
  const out = list.map((r): PageRow => ({
    i: r.i, key: r.from.key, ...(r.al.length ? { al: r.al } : {}),
    ...(r.opts.length ? {
      steps: r.steps[locale],
      opts: r.opts.map((o): PageOption => {
        const s = o.source && o.source !== recipe.id ? all.find((x) => x.id === o.source) : undefined;
        return {
          id: o.id, to: o.to, al: o.al, st: o.state, ...(o.maybe.length ? { may: o.maybe } : {}), ...(o.q ? { q: o.q } : {}), ...(o.share ? { share: o.share } : {}), ...(o.text ? { text: pick(o.text) } : {}),
          ...(Object.keys(o.notes).length ? { notes: NOTES.flatMap((k): [string, string][] => (o.notes[k] ? [[k, pick(o.notes[k]!)]] : [])) } : {}),
          ...(s ? { src: { t: s.data.title, u: href(locale, 'recipe', s.id) } } : {}), ...(o.checked ? { on: o.checked } : {}),
        };
      }),
    } : {}),
    ...(r.not.length ? { not: r.not.map((n) => ({ n: pick(n.to), why: pick(n.why) })) } : {}),
  }));
  const al = possibleAllergens(bg.allergens, ingredientNames(bg.ingredients), en ? ingredientNames(en.ingredients) : []) as string[];
  const labels = Object.fromEntries([...new Set([...al, ...out.flatMap((r) => [...(r.al ?? []), ...(r.opts ?? []).flatMap((o) => [...o.al, ...(o.may ?? [])])])])].map((a) => [a, termLabel(locale, 'allergen', a) ?? a]));
  return { rows: out, al, labels };
}
