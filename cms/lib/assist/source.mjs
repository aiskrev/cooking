// Какво от рецептата вижда доставчикът. Сървърът чете сам публикувания текст; от браузъра идват само адрес, език, версия, номер на стъпка, порции и номера на замени.
import swapData from '../../../src/lib/swap/swaps.json' with { type: 'json' };
import { ingsOf, partsOf, stepsOf, versionOf } from '../../../src/lib/assist/source.ts';
import { okServings, scaledRows, writtenLine } from '../../../src/lib/assist/calc.ts';
import { choose } from '../../../src/lib/swap/index.ts';
import { optionsFor } from '../../../src/lib/swap/rules.ts';
import { contentHash, readRecipe } from '../recipes.mjs';
import { readTranslation } from '../translations.mjs';
import { currentRelease } from '../publish.mjs';
import { isPublished } from '../community.mjs';

const lists = ['steps', 'ingredients', 'mise', 'tips', 'mistakes', 'substitutions', 'allergens'];
const norm = (d) => ({ ...d, ...Object.fromEntries(lists.map((k) => [k, Array.isArray(d[k]) ? d[k] : []])) });
/** { status, error } или публикуваната рецепта на езика на страницата. Чернова, скрита, непреведена и липсваща отговарят еднакво. */
export function published(ctx, slug, lang, version) {
  const gone = { status: 404, error: 'Рецептата не е намерена.' }, changed = { status: 409, error: 'Рецептата е променена. Презаредете страницата и попитайте пак.' };
  if (!isPublished(ctx, slug)) return gone;
  const bg = norm(readRecipe(ctx, slug).data), tr = readTranslation(ctx, slug), en = tr && !tr.error && tr.data.translation?.status === 'published' ? norm({ ...tr.data }) : null;
  if (lang === 'en' && !en) return gone;
  const live = currentRelease(ctx);
  if (live && Object.keys(live.manifest).length) { // публикувана в администрацията, но още не е на сайта; или редактирана след последното сглобяване
    const m = live.manifest[slug]; if (!m || (Array.isArray(m.locales) && !m.locales.includes(lang))) return gone;
    if (m.hash !== null && m.hash !== contentHash(ctx, slug)) return changed;
  }
  const d = lang === 'en' ? en : bg;
  return versionOf(lang, d, bg) === version ? { d, bg, en } : changed;
}

/** Избраните замени по номер на продукта и номер на заместителя; непозната → null */
function swapsOf(slug, { bg, en }, picks, base) {
  if (!picks.length) return [];
  const b = ingsOf(bg), e = en ? ingsOf(en) : b, group = bg.ingredients.flatMap((g) => (g.items ?? []).map(() => g.title));
  const rows = optionsFor(swapData, { id: slug, rows: b.map((x, i) => ({ i, bg: x.n, en: e[i]?.n ?? x.n, group: group[i], a: x.a, u: x.u })), steps: { bg: bg.steps, en: (en ?? bg).steps }, substitutions: { bg: bg.substitutions, en: en?.substitutions ?? [] } });
  let out = [];
  for (const { i, id } of picks) { const row = rows.find((r) => r.i === i), o = row?.opts.find((y) => y.id === id); if (!o || out.some((y) => y.i === i)) return null; out = choose(out, row, o, base); }
  return out;
}

/** Данните за доставчика и за проверката след него: редове с имена на източниците (S1, P1, T1…) и сметнатите редове (C1…) */
export function material(slug, lang, rec, { step, servings, swaps }) {
  const d = rec.d, ings = ingsOf(d), steps = stepsOf(d), base = d.servings;
  if (!okServings(servings) || (step !== null && step >= steps.length)) return null;
  const active = swapsOf(slug, rec, swaps, base); if (!active) return null;
  const sources = new Map(), out = { title: d.title, servings: base, ingredients: [], steps: [], notes: [], calculated: [] };
  ings.forEach((ing, i) => { const id = `P${i + 1}`, text = writtenLine(lang, ing); sources.set(id, { text, ref: { k: 'row', i } }); out.ingredients.push({ id, text }); });
  steps.forEach((s, i) => { const id = `S${i + 1}`, text = [s.title && `${s.title}.`, s.text, s.why, s.cue, s.avoid, s.time ? `${s.time} ${lang === 'bg' ? 'минути' : 'minutes'}` : ''].filter(Boolean).join(' '); sources.set(id, { text, ref: { k: 'step', n: i + 1 } }); out.steps.push({ id, text }); });
  let n = 0; for (const [p, list] of partsOf(d, rec.bg)) for (const text of list) { const id = `T${++n}`; sources.set(id, { text, ref: { k: 'part', p } }); out.notes.push({ id, about: p, text }); }
  if (d.allergens.length) { const id = `T${++n}`, text = d.allergens.join(', '); sources.set(id, { text, ref: { k: 'part', p: 'allergens' } }); out.notes.push({ id, about: 'allergens', text }); }
  const calc = servings !== base || active.length ? scaledRows(lang, ings, { step, servings, base, swaps: active }, servings).map((r) => r.line) : [];
  calc.forEach((text, i) => out.calculated.push({ id: `C${i + 1}`, text }));
  return { sources, calc, data: { ...out, state: { currentStep: step === null ? null : `S${step + 1}`, servings, swapped: active.map((s) => ({ from: s.from[lang], to: s.to[lang] })) } } };
}
