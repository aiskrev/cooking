// F06: заявките от tests/fixtures/search-queries.json върху ИСТИНСКИТЕ рецепти. Проверката не ползва кода на търсенето: времето, порциите, съставките
// и етикетите се четат направо от файловете, а продуктите се познават по отделните изрази по-долу. С WHY=1 се печата защо е всяка от първите пет.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, full } from './helpers/catalog.mjs';
import { parse, swap, without } from '../src/lib/search/parse.ts';
import { makeVocab } from '../src/lib/search/vocab.ts';
import { DIET_BANS, makeMatcher } from '../src/lib/search/match.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/search-queries.json', import.meta.url), 'utf8'));
// продукт → [сигурно го съдържа (за „с“), всеки възможен знак (за „без“)]; широкото е нарочно по-широко от кода
const MEAT = 'телешк|говежд|свинск|пилешк|пиле|агнешк|патешк|патиц|патиче|пуеш|пуйк|гъш|гъск|заешк|еленск|дивеч|фазан|гълъб|пъдпъдъц|токачк|бекон|шунка|прошут|хамон|панчета|гуанчале|салам(?!ур)|наденич|суджук|луканка|кайма|шкембе|черен дроб|фоа гра|\\b(?:beef|veal|pork|chicken|lamb|duck|turkey|goose|rabbit|venison|bacon|ham|prosciutto|jam[oó]n|pancetta|guanciale|chorizo|sausage|oxtail|foie gras|minced meat)\\b';
const FISH = 'кокоч|kokotxa|branzino|риба(?!й)|рибен|рибно|сьомга|пъстърва|лаврак|ципура|треска|хек|калкан|скумрия|аншоа|сардин|тон\\b|паламуд|змиорка|барбун|\\b(?:fish|salmon|trout|sea bass|cod|hake|turbot|mackerel|anchov|sardine|tuna|eel)';
const SEA = 'скарид|омар|краб|\\bраци\\b|миди|стрид|калмар|октопод|сепия|гребенк|лангустин|\\b(?:shrimp|prawn|lobster|crab|mussel|clam|oyster|squid|octopus|cuttlefish|scallop|langoustine)';
const DAIRY = 'мляко|сметана|сирене|кашкавал|пармезан|пекорино|моцарела|рикота|маскарпоне|извара|краве масло|\\b(?:milk|cream|cheese|parmesan|pecorino|mozzarella|ricotta|mascarpone|butter|yogh?urt)\\b';
const EGG = 'яйц|жълтък|жълтъц|белтък|белтъц|\\b(?:eggs?|yolks?)\\b', NUT = 'орех|бадем|лешник|кашу|шамфъстък|фъстък|пекан|\\b(?:walnut|almond|hazelnut|cashew|pistachio|peanut|pecan)';
const P = {
  mushrooms: ['гъби|печурк|манатарк|шийтаке|кладниц|смръчкул|mushroom|porcini|shiitake|morel'], onion: ['\\bлук\\b|лукчета|шалот|\\bonion|shallot'], garlic: ['чесън|чеснов|garlic'],
  chicken: ['пиле|пилешк|chicken'], beef: ['t-bone|рибай|телешк|говежд|вагю|beef|veal|wagyu'], pork: ['свинск|прасе|бекон|панчета|гуанчале|шунка|прошут|хамон|pork|bacon|pancetta|guanciale|prosciutto|jam[oó]n|pig(?!eon)'], lamb: ['агнешк|агне|lamb'], duck: ['патешк|патиц|duck'], turkey: ['пуеш|пуйк|turkey'],
  fish: [FISH], salmon: ['сьомга|salmon'], seafood: [SEA], rice: ['ориз|арборио|карнароли|басмати|rice|arborio|carnaroli|basmati'], pasta: ['букатини|трофие|тръфи|bucatini|trofie|паста|спагети|талятели|макарони|нудли|фиде|лазаня|равиоли|юфка|папардели|тальолини|лингуини|ригатони|удон|соба|рамен|pasta|spaghetti|noodle|tagliatelle|macaroni|ravioli|linguine|rigatoni|vermicelli|udon|soba|pappardelle'], potato: ['картоф|potato|papas'], beans: ['боб|фасул|beans?|fabes'],
  eggs: [EGG], dairy: [DAIRY], cheese: ['сирене|кашкавал|пармезан|пекорино|моцарела|рикота|маскарпоне|извара|фета|cheese|parmesan|pecorino|mozzarella|ricotta|mascarpone|feta'], cream: ['сметана|\\bcream\\b(?! cheese)'], nuts: [NUT], walnuts: ['\\bорех|walnut'], peanuts: ['фъстък|фъстъч|фъстъц|peanut'],
  gluten: ['пшенич|брашно тип|галета|хляб|спагети|бутер тесто|wheat|bread|spaghetti|puff pastry'], flour: ['брашно|\\bflour'], sugar: ['захар|sugar'], celery: ['целина|celery|celeriac'], wine: ['\\bвино|шампанско|\\bwine|champagne'], meat: [MEAT], chili: ['чили|люта чушк|лют пипер|халапеньо|chill?i|jalape|cayenne|кайен'], coriander: ['кориандър|cilantro|coriander'],
  'ягоди': ['ягод|strawberr'], 'тиква': ['тиква|pumpkin'], pumpkin: ['тиква|pumpkin'], 'fish sauce': ['рибен сос|fish sauce'],
};
// познати изключения на широкия израз: приличат, но не са
const LOOKS = /не се добавят[^)]*|no sugar, honey[^.]*|индийско орехче|nutmeg|кокосово мляко|кокосова сметана|coconut (?:milk|cream)|мускатов[а-я ]*орех[а-я]*|кокосов[а-я ]*орех[а-я]*|пъдпъдъчи яйца|quail eggs?|cream of tartar|винен оцет|wine vinegar|(?:оризов|rice)[а-я ]*(?:оцет|вино|vinegar|wine)|чушки? чили|маслодайна|butternut|butter lettuce|телешки домат[а-я]*|beef(?:steak)? tomato(?:es)?|oyster mushrooms?|oyster sauce|стриден сос|праз лук|див лук|bean sprouts|vanilla beans?|(?:rice|glass|soba|buckwheat) noodles|кашу(?:то)? (?:мляко|сирене)|ox ?tail/giu;
const B = '(?<![\\p{L}])';
const rx = Object.fromEntries(Object.entries(P).map(([k, [s]]) => [k, new RegExp(s.replace(/\\b(?=\\?[а-яa-z(])/g, B).replace(/\\b/g, '(?![\\p{L}])'), 'iu')]));
const DIET = { lenten: ['meat', 'fish', 'seafood', 'dairy', 'eggs'], vegetarian: ['meat', 'fish', 'seafood'], vegan: ['meat', 'fish', 'seafood', 'dairy', 'eggs'] };
const DIFF = { easy: 'лесна', medium: 'средна', hard: 'сложна' }, DISH = { mains: 'Основни ястия', soups: 'Супи', desserts: 'Десерти', starters: 'Мезета и закуски', sides: 'Гарнитури', pastry: 'Тестени и банични' };
const METHOD = { grilovane: 'Гриловане', pechene: 'Печене', parzhene: 'Пържене', 'bez-pechene': 'Без печене' };
const CUISINE = { italian: /италиан|italian/i, japanese: /японск|japanese/i, mexican: /мексикан|mexican/i };

const lines = (raw) => raw.lines[0].map((b, i) => `${b} ¦ ${raw.lines[1][i] ?? ''}`);
const total = (raw) => raw.bg.prepTime + raw.bg.cookTime + raw.bg.restTime;
const has = (raw, id) => lines(raw).some((l) => rx[id].test(l));
const signs = (raw, id) => lines(raw).filter((l) => rx[id].test(l.replace(LOOKS, ' ')));
/** Защо истинската рецепта НЕ отговаря; празно – отговаря. checked – продуктите, за които резултатът сам казва „Проверете“ */
function breaks(raw, x, checked) {
  const out = [], t = total(raw), each = (l, f) => { for (const y of l ?? []) f(y); };
  if (x.maxMinutes !== undefined && !(x.strict ? t < x.maxMinutes : t <= x.maxMinutes)) out.push(`време ${t}`);
  if (x.minMinutes !== undefined && !(x.strict ? t > x.minMinutes : t >= x.minMinutes)) out.push(`време ${t}`);
  if (x.servings && raw.bg.servings < x.servings) out.push(`порции ${raw.bg.servings}`);
  each(x.include, (g) => { if (![g].flat().some((id) => has(raw, id))) out.push(`няма ${g}`); });
  for (const id of [...(x.exclude ?? []), ...(x.diet ? DIET[x.diet] : [])]) for (const l of signs(raw, id)) if (!checked.has(id)) out.push(`има ${id}: ${l}`);
  if (x.dish?.length && !x.dish.some((d) => DISH[d] === raw.bg.category)) out.push(`вид ${raw.bg.category}`);
  if (x.difficulty?.length && !x.difficulty.some((d) => DIFF[d] === raw.bg.difficulty)) out.push(`трудност ${raw.bg.difficulty}`);
  if (x.method?.length && !raw.bg.method.some((m) => x.method.some((y) => METHOD[y] === m))) out.push(`начин ${raw.bg.method}`);
  if (x.notMethod?.length && raw.bg.method.some((m) => x.notMethod.some((y) => METHOD[y] === m))) out.push(`начин ${raw.bg.method}`);
  return out;
}

if (!full) test('истинските рецепти не са налични – проверката се пропуска', { skip: true }, () => {});
else for (const l of ['bg', 'en']) {
  const { kitchen, index, raw } = catalog(l), known = new Set(index.cuisines.map((c) => c.id));
  const vocab = makeVocab(index, products(kitchen, raw, l), kitchen.map((r) => r.n)), m = makeMatcher(index, kitchen);
  const P2 = (q, o = {}) => parse(q, { locale: l, cuisines: index.cuisines, vocab, ...o });
  // „без“ + определение или „направено от“: забраненото никога не става търсено
  const NEG = {
    bg: [['без мляко от бадеми', ['almonds']], ['без масло от фъстъци', ['peanuts']], ['без сос от соя', ['soy']], ['без кайма от свинско', ['pork']], ['без паста от домати', ['tomato']], ['без едър лук', ['onion']], ['без стар кашкавал', ['кашкавал']], ['без прясно изцеден лимон', ['лимон']], ['без сок от лимон', ['лимон']], ['без брашно от пшеница', ['flour', 'пшеница']], ['без брашно от елда', ['flour', 'елда']], ['без нишесте от царевица', ['нишесте', 'corn']], ['без зрял кашкавал', ['кашкавал']], ['без млад лук', ['onion']], ['без цял лук', ['onion']], ['без сух боб', ['beans']], ['без сирене от козе мляко', ['cheese', 'dairy']], ['без твърд кашкавал', ['кашкавал']], ['без чист шоколад', ['chocolate']], ['без бърз ориз', ['rice']]],
    en: [['without full fat milk', ['dairy']], ['without low fat milk', ['dairy']], ['without milk chocolate', ['dairy', 'chocolate']], ['without butter beans', ['butter', 'beans']], ['without pork sausage', ['pork', 'sausage']], ['without a lot of sugar', ['sugar']], ['without juice of lemon', ['lemon']], ['without milk from almonds', ['almonds']], ['without milk made from almonds', ['almonds']], ['without flour made from almonds', ['almonds']], ['without sauce made of soy', ['soy']]],
  };
  test(`${l}: „без“ с определение или „от“ изключва продукта и не търси нищо от него`, () => {
    for (const [q, ids] of NEG[l]) { const p = P2(q, { mode: 'smart' }); assert.deepEqual(p.exclude.map((t) => (t.id.startsWith('w:') ? t.label : t.id)), ids, q); assert.deepEqual(p.include, [], q); assert.equal(p.text, '', q); }
    // второто не е от какво е направено първото: то остава отделно условие, а не изключено
    for (const [q, out, kept] of l === 'bg' ? [['кюфтета без яйца от телешко', 'eggs', 'beef'], ['крем супа без мляко от гъби', 'dairy', 'mushrooms'], ['торта без брашно от бадеми', 'flour', 'almonds'], ['вечеря без ориз от пиле', 'rice', 'chicken'], ['салата без сирене от домати', 'cheese', 'tomato']]
      : [['soup without cream from mushrooms', 'cream', 'mushrooms'], ['no meat pasta', 'meat', 'pasta'], ['no egg pasta with chicken', 'eggs', 'pasta'], ['no chicken pasta', 'chicken', 'pasta']]) {
      const p = P2(q, { mode: 'smart' }); assert.deepEqual(p.exclude.map((t) => t.id), [out], q); assert.ok(p.include.flat().some((t) => t.id === kept), q); }
    if (l === 'bg') { const p = P2('без лешников десерт'); assert.deepEqual([p.exclude.map((t) => t.id), p.dish], [['hazelnuts'], ['desserts']]); assert.ok(P2('торта без мляко от бисквити').exclude.some((t) => t.id === 'dairy')); }
    else { const p = P2('not spicy chicken'); assert.deepEqual([p.exclude.map((t) => t.id), p.include.flat().map((t) => t.id)], [['chili'], ['chicken']]); }
  });
  test(`${l}: всяка рецепта има данни за съставките`, () => { assert.ok(kitchen.length > 500); for (const r of kitchen) { assert.ok(index.r[r.i][0].length, r.i); assert.ok(r.m > 0 && r.s > 0, r.i); } });
  for (const x of fixture[l]) test(`${l} върху рецептите: ${x.q}`, (ctx) => {
    if (x.cuisine?.some((c) => !known.has(c))) return ctx.skip('кухнята още няма рецепти');
    const p = P2(x.q);
    assert.equal(p.plain, !!x.plain, `разбор: ${JSON.stringify(p.chips)}`);
    if (p.plain) return;
    const name = (t) => (t.id.startsWith('w:') ? t.label : t.id);
    assert.deepEqual([p.exclude.map(name), p.include.map((g) => (g.length > 1 ? g.map(name) : name(g[0]))), p.maxMinutes, p.servings, p.dish, p.diet, p.text], [x.exclude ?? [], x.include ?? [], x.maxMinutes, x.servings, x.dish ?? [], x.diet, x.text ?? '']);
    const hits = m.search(p);
    for (const { r, v } of hits.slice(0, 5)) {
      const checked = new Set(v.checks.map((c) => name(c.term)));
      if (process.env.WHY) ctx.diagnostic(`${r.n} — ${v.why.map((w) => w.kind + ':' + (w.value ?? w.line ?? w.terms?.map((t) => t.label) ?? w.ids ?? w.tagged)).join('; ')}${v.checks.length ? ` | ПРОВЕРЕТЕ ${v.checks.map((c) => `${c.term.label}: ${c.line} (${c.why})`).join('; ')}` : ''}`);
      assert.deepEqual(breaks(raw.get(r.i), x, checked), [], r.n);
      assert.ok(v.why.length || v.checks.length, 'няма обяснение');
    }
    // нищо очевидно подходящо не е пропуснато
    const got = new Set(hits.map((h) => h.r.i));
    const missed = kitchen.filter((r) => !got.has(r.i) && !breaks(raw.get(r.i), x, new Set()).length && !(x.cuisine?.length && !CUISINE[x.cuisine[0]].test(raw.get(r.i).bg.cuisine ?? '')));
    ctx.diagnostic(`резултати ${hits.length}, пропуснати ${missed.length}`);
    if (process.env.WHY) for (const r of missed) ctx.diagnostic(`  пропусната: ${r.n} ${[...p.exclude, ...(p.diet ? DIET_BANS[p.diet].map((id) => ({ id })) : [])].map((t) => [t.id, m.presence(r, t)]).filter(([, y]) => y.level > 1).map(([id, y]) => `${id}: ${y.line ?? r.x}`)} ${p.include.flat().map((t) => [t.id, m.presence(r, t)]).filter(([, y]) => y.level < 3).map(([id, y]) => `${id} ${y.level}: ${y.line}`)}`);
  });
  test(`${l}: „без …“ важи за ВСИЧКИ резултати, не само за първите пет`, () => {
    const bad = [];
    for (const id of ['onion', 'garlic', 'mushrooms', 'eggs', 'nuts', 'walnuts', 'pork', 'fish', 'seafood', 'celery', 'meat', 'cream', 'cheese']) {
      const hits = m.search({ exclude: [{ id, label: id }] }); assert.ok(hits.length, id);
      bad.push(...hits.filter((h) => h.v.sure).flatMap((h) => signs(raw.get(h.r.i), id).map((s) => `${id}: ${h.r.n}: ${s}`)));
    }
    assert.deepEqual(bad, []);
  });
  test(`${l}: при нула предложенията наистина водят до рецепти, а „без“ е последно и отделно`, () => {
    let zero = 0;
    for (const x of fixture[l]) {
      const p = P2(x.q); if (p.plain || m.search(p).length) continue;
      zero++;
      const o = m.relax(p); assert.ok(o.length, x.q);
      const firstEx = o.findIndex((y) => y.kind === 'exclude'); if (firstEx >= 0) assert.ok(o.slice(firstEx).every((y) => y.kind === 'exclude'), x.q);
      for (const y of o) {
        const q = y.kind === 'max' ? swap(p, 'max', l === 'bg' ? `до ${y.value} минути` : `up to ${y.value} minutes`) : y.kind === 'min' ? swap(p, 'min', l === 'bg' ? `поне ${y.value} минути` : `at least ${y.value} minutes`) : y.kind === 'servings' ? swap(p, 'servings', l === 'bg' ? `за ${y.value} души` : `for ${y.value} people`) : without(p, y.key);
        const n = P2(q, { mode: 'smart' }); assert.ok(m.search(n).length, `${x.q} → ${q}`);
        if (y.kind !== 'exclude') assert.deepEqual(n.exclude.map((t) => t.id), p.exclude.map((t) => t.id), `${x.q} → ${q}`);
      }
    }
    assert.ok(zero > 2);
  });
}
function products(kitchen, raw, l) { const s = new Set(); for (const r of kitchen) for (const n of raw.get(r.i).lines[l === 'bg' ? 0 : 1]) { const w = n.replace(/\(.*$/, '').trim(); if (/^\p{L}+$/u.test(w)) s.add(w); } return [...s]; }
