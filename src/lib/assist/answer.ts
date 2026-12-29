// Помощ по правила: от въпрос и състояние на рецептата към отговор. Без мрежа и без страница (tests/assist.test.mjs).
//   facts       – дословно от рецептата, с връзка към реда или стъпката
//   calc        – от съществуващите функции за порции и замени (calc.ts)
//   suggestions – извън рецептата; показват се отделно и с това обяснение
// Каквото няма в рецептата, не се допълва: отговорът е „Няма го в тази рецепта“.
import { tAssist } from '../../i18n/features/assist.ts';
import { conceptById } from '../search/concepts.ts';
import { stemsOf } from '../search/vocab.ts';
import { fold, fromLatin } from '../kitchen/words.ts';
import { swapLine } from '../swap/line.ts';
import { lineFor, MAX, nameOf as productName, okServings, scaledRows, writtenLine } from './calc.ts';
import { absentProduct, conceptsIn, linesOf, mention, mentioned, mentionsTech, partOf, rowsIn, score, search, size, techsIn, wanted, type Line } from './find.ts';
import { FREEZE, INSIDE, INSIDE_Q, RAW, risksOf, TOPIC, type Risk } from './risk.ts';
import type { Answer, Ask, Ctx, Intent, Part, PartKey, SwapOpt } from './types.ts';
import * as W from './words.ts';

export const MAX_QUESTION = 300;
type Key = Parameters<typeof tAssist>[1];
const TIME_WORDS = /\d+\s*(?:[–-]\s*\d+\s*)?(?:мин|час|ч\.|сек|дни|ден|денонощ|min|hour|sec|day|h(?!\p{L}))|(?:половин|един|два|три|цяла|half an|an|one|two|overnight)\s*(?:час|нощ|hour)|през нощта|overnight/iu;
const HEAT_WORDS = /°|градус|degrees|(?<!\p{L})(?:огън|огъня|котлон|жар|heat|flame|hob)(?!\p{L})/iu;
const OVEN = /фурн|(?<!\p{L})oven/iu, COLD = /хладилн|замраз|размраз|refrigerat|fridge|freez|thaw/iu;
const AMOUNT = /\d\s*(?:г|кг|мл|л|с\. ?л\.|ч\. ?л\.|ч\. ?ч\.|g|kg|ml|l|tbsp|tsp|cups?)(?!\p{L})/iu;

/** Какво иска въпросът. Редът има значение: „колко време“ не е количество, „какво следва“ не е търсене. */
export function intentOf(c: Ctx, q: string): Intent {
  if (W.NEXT.test(q)) return 'next';
  if (W.SWAP.test(q)) return 'swap';
  if (W.TIME.test(q)) return 'time';
  if (W.NUTRITION.test(q)) return 'nutrition';
  if (W.COST.test(q)) return 'cost';
  if (W.DONE.test(q)) return 'done';
  if (W.servingsIn(q, c.state.base) !== undefined || W.QUANTITY.test(q)) return 'quantity';
  const about = rowsIn(c, q).length > 0;
  if (W.HOWMUCH.test(q) && !W.NOT_AMOUNT.test(q) && (about || absentProduct(c, q))) return 'quantity';
  if (W.HEAT.test(q)) return 'heat';
  if (W.STEP.test(q) || W.FIRST.test(q) || W.LAST.test(q)) return 'step';
  if (W.SWAP_WEAK.test(q) && about) return 'swap';
  if (W.TECH.test(q) || (W.DEFINE.test(q) && techsIn(c.l, q).length && size(wanted(c.l, q)) <= 2)) return 'technique';
  if (W.DEFINE.test(q) && !about) return 'define';
  if (W.HAS.test(q) && (about || absentProduct(c, q))) return 'product';
  // само име на продукт
  if (size(wanted(c.l, q)) <= 2 && (about || absentProduct(c, q))) return 'product';
  return 'search';
}

export function answer(c: Ctx, ask: Ask): Answer {
  const r = reply(c, ask);
  // „kolko vreme se peche“: българска страница без българска клавиатура
  if (c.l !== 'bg' || r.tag !== 'none' || ask.intent || /[а-я]/i.test(ask.text)) return r;
  const plain = fold(ask.text), bg = fromLatin(plain);
  return bg === plain ? r : reply(c, { ...ask, text: bg });
}

function reply(c: Ctx, ask: Ask): Answer {
  const { l, state } = c, q = fold(ask.text), x = (k: Key, p?: Record<string, string | number>) => tAssist(l, k, p);
  const risks = ask.intent ? [] : risksOf(ask.text), intent = ask.intent ?? intentOf(c, q);
  const a: Answer = { tag: 'rules', intent, risks, lead: '', facts: [], calc: [], suggestions: [], warn: [], notes: [], choices: [] };
  const list = (v: readonly string[]) => new Intl.ListFormat(l === 'bg' ? 'bg-BG' : 'en-GB', { type: 'conjunction' }).format(v);
  const portions = (n: number) => tAssist.n(l, 'state.portions', n);
  const none = (text: string = x('none')): Answer => { a.tag = 'none'; a.lead = text; if (text === x('none')) a.notes.push(x('none.hint')); return a; };
  /** Продуктът го няма в списъка; ако стъпките го споменават, това се показва */
  const missing = (name: string): Answer => {
    const m = mentioned(c, name); if (!m.length) return none(x('absent', { name }));
    a.lead = x('absent.text', { name }); a.facts.push(...m); return done();
  };
  const done = (): Answer => {
    if (state.servings !== state.base && a.facts.some((f) => f.ref?.k === 'step' && AMOUNT.test(f.text))) a.notes.push(state.base === 1 ? x('amounts.one') : x('amounts', { n: state.base }));
    return a;
  };
  const add = (to: Part[], p: Part) => { if (!to.some((y) => y.text === p.text && JSON.stringify(y.ref) === JSON.stringify(p.ref))) to.push(p); };
  const row = (i: number): Part => ({ text: writtenLine(l, c.ings[i]!), ref: { k: 'row', i } });
  /** Замените, които засягат стъпката: текстът ѝ остава оригиналният */
  const stepSwaps = (n: number) => { for (const s of state.swaps) if (c.swap.rows.find((r) => r.i === s.i)?.steps?.includes(n)) add(a.calc, { text: x('step.swap', { to: s.to[l], from: c.ings[s.i]?.n ?? s.from[l] }), ref: { k: 'row', i: s.i } }); };
  const stepFacts = (i: number) => {
    const s = c.steps[i]!, ref = { k: 'step', n: i + 1 } as const;
    add(a.facts, { text: [s.title, s.text].filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 '), ref });
    if (s.cue) add(a.facts, { text: x('cue', { text: s.cue }), ref });
    if (s.avoid) add(a.facts, { text: x('avoid', { text: s.avoid }), ref });
    stepSwaps(i + 1);
  };

  // ---------- рисковите въпроси ----------
  if (risks.length) {
    a.warn.push(x('risk'));
    for (const r of ['pregnancy', 'children', 'allergy', 'health', 'canning'] as const) if (risks.includes(r)) a.warn.push(x(`risk.${r}`));
    if (risks.includes('allergy')) allergens();
    // „с какво да заменя брашното при алергия“ получава и замените, и предупреждението
    if (!(intent === 'swap' || (intent === 'quantity' && !risks.includes('storage') && !risks.includes('canning')))) return risky(risks as Risk[]);
  } else if (intent !== 'swap' && conceptsIn(q).some((k) => conceptById.get(k)?.a) && /(?<!\p{L})(?:съдържа|без|има ли|contain|free|without|is there|are there|any)/iu.test(q)) {
    // „има ли ядки“, „съдържа ли мляко“ – въпрос за алерген, дори да не е казано
    a.warn.push(x('risk'), x('risk.allergy')); a.risks.push('allergy'); allergens();
    for (const i of rowsIn(c, q)) add(a.facts, { text: x('al.row', { line: writtenLine(l, c.ings[i]!) }), ref: { k: 'row', i } });
    return done();
  }

  function allergens(): void {
    const asked = [...new Set(conceptsIn(q).flatMap((k) => conceptById.get(k)?.a ?? []))].map((k) => c.swap.labels[k] ?? LABEL[k]?.[l] ?? k), ref = { k: 'part', p: 'allergens' } as const;
    const low = (v: readonly string[]) => v.map((s) => s.toLocaleLowerCase(l)).join(', ');
    const has = asked.filter((k) => c.page.al.includes(k)), not = asked.filter((k) => !c.page.al.includes(k)), may = not.filter((k) => c.page.may.includes(k));
    if (has.length) add(a.facts, { text: x('al.has', { list: low(has) }), ref });
    if (not.length) a.lead ||= may.length ? x('al.maylead', { list: low(may) }) : x('al.hasnt', { list: low(not) });
    if (has.length) a.lead ||= x('risk.lead');
    if (!c.page.al.length) { if (!may.length) a.lead = x('al.none'); } else if (!has.length || not.length || !asked.length) add(a.facts, { text: x('al.lead', { list: low(c.page.al) }), ref });
    if (!asked.length && c.page.may.length) add(a.calc, { text: x('al.may', { list: low(c.page.may) }) });
    const own = [...new Set(state.swaps.flatMap((s) => s.to.al))].map((k) => c.swap.labels[k] ?? LABEL[k]?.[l] ?? k);
    if (own.length) add(a.calc, { text: x('al.swaps', { list: low(own) }) });
  }

  function risky(rs: Risk[]): Answer {
    const rest = rs.filter((r) => r !== 'allergy'), found: Part[] = [], lines = linesOf(c), w = wanted(l, q, W.HEAT), rows = rowsIn(c, q), says = rows.map((i) => mention(c, i)).filter((r): r is RegExp => !!r);
    // „каква температура да е пилето вътре“ в рецепта без пиле
    const absent = rs.includes('safety') && !rows.length ? absentProduct(c, q) : null; if (absent) return missing(absent);
    if (rs.includes('safety') && c.page.core) a.warn.push(x(`core.${c.page.core}`));
    const inside = rs.includes('safety') && INSIDE_Q.some((re) => re.test(q));
    const about = (t: Line) => !says.length || says.some((re) => re.test(`${t.n ? `${c.steps[t.n - 1]!.title} ${c.steps[t.n - 1]!.text}` : ''} ${t.text}`));
    for (const r of rest) {
      const hits = lines.filter((t) => (r !== 'safety' ? TOPIC[r].test(t.text) || (r === 'storage' && t.field === 'storage') : inside ? INSIDE.test(t.text) || (rows.length > 0 && t.field === 'cue' && about(t)) : RAW.test(q) && RAW.test(t.text) && about(t)));
      // Температурата на каймата не е температурата на пуйката: щом има редове за продукта от въпроса, другите отпадат
      const own = r === 'safety' && says.length ? hits.filter((t) => about(t) || !t.n) : hits, use = own.some((t) => t.n || INSIDE.test(t.text)) ? own : hits;
      const ranked = use.map((t, i) => ({ t, i, s: (t.field === 'storage' ? 5 : 0) + score(l, w, `${t.n ? c.steps[t.n - 1]!.title : ''} ${t.text}`) })).sort((p, n) => n.s - p.s || p.i - n.i);
      for (const { t } of ranked.slice(0, r === 'safety' ? 8 : 4)) add(found, { text: t.text, ref: t.ref });
    }
    found.forEach((f) => add(a.facts, f));
    if (rest.length) {
      const cold = FREEZE.test(q) && !found.some((f) => FREEZE.test(f.text));
      if (found.length) a.lead ||= x(inside && !found.some((f) => INSIDE.test(f.text)) ? 'risk.inside.none' : cold ? 'risk.freeze.none' : 'risk.lead');
      else if (inside) { a.lead ||= c.page.core ? a.warn.pop()! : x('risk.inside.none'); }
      else if (rest.includes('storage')) a.lead ||= x('risk.storage.none');
      else if (rest.includes('canning')) a.lead ||= x('risk.canning.none');
      else a.lead ||= x('risk.none');
    }
    if (!a.facts.length && !a.calc.length) a.tag = 'none';
    return done();
  }

  // ---------- останалите ----------
  const whole = ask.intent ? undefined : W.PART_WORDS.find(([, re]) => re.test(q));
  if (whole && !(intent === 'swap' && rowsIn(c, q).length)) {
    const v = whole[0].flatMap((p) => partOf(c, p).map((text): Part => ({ text, ref: { k: 'part', p } })));
    if (!v.length && whole[0].includes('mistakes')) linesOf(c).filter((y) => y.field === 'avoid').slice(0, 5).forEach((y) => v.push({ text: y.text, ref: y.ref }));
    if (v.length) { a.lead = x('found'); a.facts = v; return done(); }
  }
  switch (intent) {
    case 'next': return next();
    case 'step': return step();
    case 'swap': return swap();
    case 'quantity': return quantity();
    case 'technique': return technique();
    case 'time': return time();
    case 'done': return ready();
    case 'heat': return heat();
    case 'nutrition': case 'cost': a.lead = x(intent); return a;
    case 'product': return product();
    case 'define': return free('define');
    default: return free('found');
  }

  function next(): Answer {
    const said = W.STEP.exec(q), n = said ? Number(said[1] ?? said[2]) : null, at = n !== null ? n - 1 : state.step;
    if (at !== null && (at < 0 || at >= c.steps.length)) return none(tAssist.n(l, 'step.absent', c.steps.length));
    if (at === null) { a.lead = x('next.start'); stepFacts(0); return done(); }
    if (at + 1 < c.steps.length) { a.lead = x('next.lead', { n: at + 1 }); stepFacts(at + 1); return done(); }
    const end = (['plating', 'serving'] as PartKey[]).flatMap((p) => partOf(c, p).map((text): Part => ({ text, ref: { k: 'part', p } })));
    a.lead = x(end.length ? 'next.end' : 'next.endOnly', { n: at + 1 }); a.facts.push(...end); return a;
  }
  function step(): Answer {
    const m = W.STEP.exec(q), i = m ? Number(m[1] ?? m[2]) - 1 : W.LAST.test(q) ? c.steps.length - 1 : 0;
    if (i < 0 || i >= c.steps.length) return none(tAssist.n(l, 'step.absent', c.steps.length));
    a.lead = x('step.lead', { n: i + 1 }); stepFacts(i); return done();
  }

  function pick(rows: readonly number[]): void {
    const seen = new Set<string>();
    a.choices = rows.flatMap((i) => { const label = productName(c.ings[i]!); if (seen.has(label)) return []; seen.add(label); return [{ label, ask: { text: x('swap.lead', { name: label }).replace(/:$/, ''), intent: 'swap' as const, row: i } }]; });
  }
  function swap(): Answer {
    const t = W.swapTarget(q), hits = ask.row !== undefined ? [ask.row] : ask.intent ? [] : rowsIn(c, t.x), can = c.swap.rows.filter((r) => r.opts?.length).map((r) => r.i);
    if (!hits.length) {
      const absent = ask.intent ? null : absentProduct(c, t.x), asked = !ask.intent && size(wanted(l, t.x, W.SWAP)) > 0;
      if (absent || asked) a.tag = 'none';
      a.lead = absent ? x('absent', { name: absent }) : asked ? x('unknown') : can.length ? x('pick') : x('swap.nothing');
      if (can.length) { if (absent || asked) a.notes.push(x('pick')); pick(can); }
      return a;
    }
    if (hits.length > 2) { a.lead = x('pick'); pick(hits); return a; }
    let any = false;
    for (const i of hits) {
      const r = c.swap.rows.find((y) => y.i === i), ing = c.ings[i]!, on = state.swaps.find((s) => s.i === i), said = mention(c, i);
      a.lead ||= x('swap.lead', { name: productName(ing) });
      if (on) add(a.calc, { text: x('swap.now', { line: lineFor(l, i, ing, state.servings, state.base, state.swaps) }), ref: { k: 'row', i } });
      for (const o of r?.opts ?? []) {
        const line = swapLine(l, { to: o.to, base: state.base, ...(o.q ?? {}), ...(o.share ? { rest: 1 - o.share } : {}) }, ing, state.servings, state.base);
        any = true;
        if (o.st === 'recipe') { if (o.text) add(a.facts, { text: o.text, ref: { k: 'part', p: 'swaps' } }); add(a.calc, { text: [x('swap.recipe', { line }), ...(o.q ? [] : [x('swap.noamount')]), ...al(o)].join(' ') }); continue; }
        add(a.suggestions, { text: [`${line}.`, x(o.st === 'checked' ? 'swap.checked' : 'swap.suggestion'), ...(o.q ? [] : [x('swap.noamount')]), ...(o.notes ?? []).map(([, t2]) => t2), ...al(o)].join(' ') });
      }
      for (const n of r?.not ?? []) add(a.suggestions, { text: x('swap.not', { name: n.n, why: n.why }) });
      // рецептата понякога казва нещо за продукта, без да дава заместител („в най-простия вариант няма яйца“)
      if (said) for (const s of partOf(c, 'swaps')) if (said.test(s)) add(a.facts, { text: s, ref: { k: 'part', p: 'swaps' } });
    }
    if (t.y) {
      const y = stemsOf(t.y).filter((s) => !W.STOP.has(s)), known = hits.some((i) => c.swap.rows.find((r) => r.i === i)?.opts?.some((o) => stemsOf(o.to[l]).some((s) => y.includes(s))));
      if (y.length && !known) a.notes.push(x('swap.nodata', { name: t.y }));
    }
    if (any) a.notes.push(x('swap.how')); else { a.lead = x('swap.none', { name: productName(c.ings[hits[0]!]!) }); if (!a.facts.length && !a.calc.length && !a.suggestions.length) a.tag = 'none'; }
    return a;
  }
  function al(o: SwapOpt): string[] {
    const n = (v: readonly string[]) => list(v.map((k) => (c.swap.labels[k] ?? k).toLocaleLowerCase(l)));
    return [...(o.al.length ? [x('swap.al', { list: n(o.al) })] : []), ...(o.may?.length ? [x('swap.may', { list: n(o.may) })] : [])];
  }

  function quantity(): Answer {
    const said = ask.servings ?? W.servingsIn(q, state.base), n = said ?? state.servings;
    if (!okServings(n)) { a.lead = x('qty.max', { n: MAX }); a.tag = 'none'; return a; }
    const hits = ask.row !== undefined ? [ask.row] : ask.intent ? [] : rowsIn(c, q);
    const more = () => { a.choices = [...new Set([state.base / 2, state.base * 1.5, state.base * 2].map((v) => Math.max(1, Math.round(v))))].filter((v) => v !== n && okServings(v)).map((v) => ({ label: x('qty.for', { n: portions(v) }), ask: { text: x('qty.for', { n: portions(v) }), intent: 'quantity', servings: v, ...(ask.row !== undefined ? { row: ask.row } : hits.length === 1 ? { row: hits[0] } : {}) } })); };
    if (hits.length) {
      a.lead = x('qty.one', { portions: portions(n) });
      for (const i of hits.slice(0, 5)) {
        const ing = c.ings[i]!, now = lineFor(l, i, ing, n, state.base, state.swaps);
        if (!ing.s && !state.swaps.some((s) => s.i === i)) { add(a.facts, { text: x('qty.fixed', { line: writtenLine(l, ing) }), ref: { k: 'row', i } }); continue; }
        add(a.facts, { text: x('qty.base', { portions: portions(state.base), line: writtenLine(l, ing) }), ref: { k: 'row', i } });
        if (now !== writtenLine(l, ing)) add(a.calc, { text: x('qty.now', { portions: portions(n), line: now }), ref: { k: 'row', i } });
      }
      more(); return a;
    }
    const absent = ask.intent ? null : absentProduct(c, q);
    if (absent) return missing(absent);
    const rows = scaledRows(l, c.ings, state, n);
    if (!rows.length) { a.lead = x('qty.none'); return a; }
    more();
    if (n === state.base && !state.swaps.length && said === undefined) { a.lead = x('qty.same', { portions: portions(n) }); a.notes.push(x('qty.rest')); return a; }
    a.lead = x('qty.lead', { portions: portions(n), base: portions(state.base) });
    a.calc = rows.map((r) => ({ text: r.line, ref: { k: 'row', i: r.i } }));
    c.ings.forEach((ing, i) => { if (!rows.some((r) => r.i === i) && /\d|[½¼¾⅓⅔]/.test(ing.n)) add(a.facts, { text: x('qty.fixed', { line: writtenLine(l, ing) }), ref: { k: 'row', i } }); });
    a.notes.push(x('qty.rest'));
    return a;
  }

  function technique(): Answer {
    const said = ask.tech ? [ask.tech] : ask.intent ? [] : techsIn(l, q), cur = state.step === null ? null : c.steps[state.step]!, own = c.page.tech.slice(0, c.page.own);
    const nameOf = (k: string) => c.page.tech.find((t) => t.key === k)?.name ?? k;
    const here = !said.length && cur ? c.page.tech.map((t) => t.key).filter((k) => mentionsTech(l, k, [cur.title, cur.text].join('. '))) : [];
    const keys = said.length ? said : here.length ? here : own.map((t) => t.key);
    const link = (k: string) => { const t = c.page.tech.find((y) => y.key === k); if (!t) return; for (const s of t.quotes ?? []) add(a.suggestions, { text: x('tech.quote', { text: s.text }), ref: { k: 'link', url: s.url, name: s.name } }); if (t.url) add(a.suggestions, { text: x('tech.page', { name: t.name }), ref: { k: 'link', url: t.url, name: t.name } }); };
    if (!keys.length) {
      const t = partOf(c, 'technique'); if (!t.length) return none(x('tech.none'));
      a.lead = x('risk.lead'); t.forEach((text) => a.facts.push({ text, ref: { k: 'part', p: 'technique' } })); return a;
    }
    const inText = (k: string) => linesOf(c).filter((t) => t.n && t.field !== 'title' && mentionsTech(l, k, t.text));
    const told = (t: Line) => TIME_WORDS.test(t.text) || HEAT_WORDS.test(t.text);
    if (said.length && !said.some((k) => own.some((t) => t.key === k) || inText(k).length)) { none(x('tech.absent', { name: nameOf(said[0]!) })); link(said[0]!); return a; }
    a.lead = said.length ? x('tech.one', { name: nameOf(said[0]!) }) : x(here.length ? 'tech.step' : 'tech.recipe', { n: (state.step ?? 0) + 1, list: list(keys.map(nameOf)) });
    // общото описание на техниката е за цялата рецепта; при точен въпрос – само ако говори за нея
    for (const text of partOf(c, 'technique')) if (!said.length || said.some((k) => mentionsTech(l, k, text)) || said.every((k) => own.some((t) => t.key === k) && own.length === 1)) add(a.facts, { text, ref: { k: 'part', p: 'technique' } });
    if (here.length) stepFacts(state.step!);
    else for (const k of keys.slice(0, 2)) for (const t of inText(k).sort((p, n) => Number(told(n)) - Number(told(p))).slice(0, said.length ? 3 : 1)) add(a.facts, { text: t.text, ref: t.ref });
    if (!a.facts.length) a.lead = `${a.lead} ${x('tech.none')}`;
    keys.slice(0, 2).forEach(link);
    if (!said.length && keys.length > 1) a.choices = keys.map((k) => ({ label: nameOf(k), ask: { text: nameOf(k), intent: 'technique', tech: k } }));
    return done();
  }

  function time(): Answer {
    const w = wanted(l, q, W.TIME), t = c.page.times, some = size(w) > 0;
    if (some) {
      const hits = search(c, w, { only: (y: Line) => TIME_WORDS.test(y.text) });
      hits.forEach((h) => add(a.facts, h));
      // време на стъпката, което го няма в текста ѝ
      c.steps.forEach((s, i) => { if (s.time && !TIME_WORDS.test(s.text) && score(l, w, `${s.title} ${s.text}`) >= Math.ceil(size(w) * 0.6)) add(a.facts, { text: x('time.step', { name: s.title || x('ref.step', { n: i + 1 }), n: s.time }), ref: { k: 'step', n: i + 1 } }); });
      if (a.facts.length) { a.lead = x('found'); return done(); }
      const gone = absentProduct(c, q); if (gone) return missing(gone);
    }
    a.lead = x(some ? 'time.missing' : 'time.totals');
    for (const [k, v] of [['prep', t.prep], ['cook', t.cook], ['rest', t.rest]] as const) if (v) a.facts.push({ text: x(`time.${k}`, { t: v }), ref: { k: 'part', p: 'about' } });
    a.calc.push({ text: x('time.total', { t: t.total }) });
    return a;
  }
  function ready(): Answer {
    const w = wanted(l, q, W.DONE), cues = c.steps.flatMap((s, i) => (s.cue ? [{ i, text: s.cue, t: `${s.title} ${s.text} ${s.cue}` }] : []));
    const about = size(w) ? cues.filter((y) => score(l, w, y.t) >= Math.ceil(size(w) * 0.6)) : [];
    const hits = about.length ? about : size(w) ? [] : state.step !== null && c.steps[state.step]!.cue ? cues.filter((y) => y.i === state.step) : cues;
    if (hits.length) { a.lead = x('done.lead'); hits.slice(0, 5).forEach((y) => a.facts.push({ text: y.text, ref: { k: 'step', n: y.i + 1 } })); return done(); }
    if (size(w)) { const s = search(c, w); if (s.length) { a.tag = 'search'; a.lead = `${x('done.none')} ${x('found')}`; a.facts = s; return done(); } }
    return none(x('done.none'));
  }
  function heat(): Answer {
    const w = wanted(l, q, W.HEAT), deg = /градус|температур|degrees|temperature|how hot|колко (?:силен|силно|топл|горещ)/iu.test(q), oven = OVEN.test(q), cold = FREEZE.test(q) || /хладилн|refrigerat|fridge/iu.test(q);
    // „на колко градуса“ не е въпрос за хладилника
    const all = linesOf(c).filter((y) => (HEAT_WORDS.test(y.text) || (deg && y.field === 'temperature')) && (cold || !COLD.test(y.text)));
    const near = size(w) ? all.filter((y) => score(l, w, `${y.n ? c.steps[y.n - 1]!.title : ''} ${y.text}`) > 0) : [], baked = oven ? all.filter((y) => OVEN.test(y.text) && /°/.test(y.text)) : [], use = baked.length ? baked : near.length ? near : all;
    // „фурна“ без въпрос за градуси е обикновено търсене
    if (!deg && !near.length) { const s = search(c, wanted(l, q)); if (s.length) { a.tag = 'search'; a.lead = x('found'); a.facts = s; return done(); } }
    if (!use.length) return none(x('heat.none'));
    const first = use.filter((y) => /°/.test(y.text)), rest = use.filter((y) => !first.includes(y));
    a.lead = x(oven && !baked.length && !near.some((y) => OVEN.test(y.text)) ? 'heat.nooven' : 'heat.lead'); [...first, ...(first.length ? rest.filter((y) => y.field === 'temperature') : rest)].slice(0, 5).forEach((y) => add(a.facts, { text: y.text, ref: y.ref }));
    return done();
  }

  function product(): Answer {
    const hits = rowsIn(c, q);
    if (!hits.length) { const n = absentProduct(c, q); return n ? missing(n) : none(); }
    a.lead = x('found');
    for (const i of hits.slice(0, 5)) {
      add(a.facts, row(i));
      const now = lineFor(l, i, c.ings[i]!, state.servings, state.base, state.swaps);
      if (now !== writtenLine(l, c.ings[i]!)) add(a.calc, { text: x('qty.now', { portions: portions(state.servings), line: now }), ref: { k: 'row', i } });
    }
    const w = wanted(l, q, W.HAS), names = hits.slice(0, 5).map((i) => mention(c, i)).filter((r): r is RegExp => !!r), lines = linesOf(c).filter((y) => y.n && y.field === 'text' && names.some((r) => r.test(y.text)));
    // „кога се слага сиренето“: първо изреченията, в които го има и останалото от въпроса
    lines.map((y, i) => ({ y, i, s: score(l, w, y.text) })).sort((p, n) => n.s - p.s || p.i - n.i).slice(0, 4).sort((p, n) => p.i - n.i).forEach(({ y }) => add(a.facts, { text: y.text, ref: y.ref }));
    return done();
  }
  function free(lead: 'found' | 'define'): Answer {
    const w = wanted(l, q), s = search(c, w);
    if (s.length) { a.tag = 'search'; a.lead = x(lead); a.facts = s; return done(); }
    const n = absentProduct(c, q); if (n) return missing(n);
    return none();
  }
}
/** Имената на алергените, когато страницата няма за тях етикет (не са в рецептата) */
const LABEL: Record<string, Record<'bg' | 'en', string>> = {
  'Глутен': { bg: 'глутен', en: 'gluten' }, 'Мляко и млечни продукти': { bg: 'мляко и млечни продукти', en: 'milk and dairy' }, 'Яйца': { bg: 'яйца', en: 'eggs' }, 'Риба': { bg: 'риба', en: 'fish' }, 'Ракообразни': { bg: 'ракообразни', en: 'crustaceans' }, 'Мекотели': { bg: 'мекотели', en: 'molluscs' },
  'Фъстъци': { bg: 'фъстъци', en: 'peanuts' }, 'Ядки': { bg: 'ядки', en: 'nuts' }, 'Сусам': { bg: 'сусам', en: 'sesame' }, 'Соя': { bg: 'соя', en: 'soy' }, 'Целина': { bg: 'целина', en: 'celery' }, 'Горчица': { bg: 'горчица', en: 'mustard' }, 'Сулфити (вино)': { bg: 'сулфити (вино)', en: 'sulphites (wine)' },
};
