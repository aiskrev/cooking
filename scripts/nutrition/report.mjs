// Проверим отчет за съпоставките (F05): покритие с числител и знаменател и списък за редактор.
//   node scripts/nutrition/report.mjs [--list] [--json]      (в контейнер: bash tools/c20/unit.sh е за тестовете; виж docs/NUTRITION.md)
import fs from 'node:fs';
import { compute } from '../../src/lib/nutrition/engine.ts';
import { matchLine } from '../../src/lib/nutrition/match.ts';
import { ids, input } from '../../tools/c20/swap-lib.mjs';

const load = (f) => JSON.parse(fs.readFileSync(new URL(`../../src/lib/nutrition/${f}`, import.meta.url), 'utf8'));
export function report() {
  const map = load('map.json'), foods = load('foods.json');
  const per100 = Object.fromEntries(Object.entries(foods.foods).map(([k, v]) => [k, v.n]));
  const all = ids(), count = { ok: 0, unreliable: 0, none: 0 }, noFood = new Map(), noUnit = new Map(), blocking = new Map(), used = new Set();
  const reasons = {}; let lines = 0, matched = 0;
  const add = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const id of all) {
    const r = input(id), portions = r.data.servings, ctx = { portions, steps: r.steps.bg.map((s) => s.text).join(' ') };
    const rows = r.data.ingredients.flatMap((g) => g.items.map((it) => ({ it, group: g.title }))).flatMap(({ it, group }, i) => {
      const x = { i, n: typeof it === 'string' ? it : it.name, group, ...(typeof it === 'string' ? {} : { a: it.amount, u: it.unit, o: it.note }) };
      const line = matchLine(map, foods, x, x.n, ctx);
      if (!line) return [];
      if (line.f) { matched++; used.add(line.f); } else add(line.why === 'nounit' ? noUnit : noFood, line.why === 'nounit' ? `${x.n} [${x.u || 'бр.'}]` : x.n);
      return [line];
    });
    lines += rows.length;
    const res = compute(rows, per100, 1, portions);
    count[res.status]++;
    for (const m of res.missing.filter((m) => m.key)) { add(blocking, m.n); reasons[m.why] = (reasons[m.why] ?? 0) + 1; }
    if (res.frying.length) reasons.frying = (reasons.frying ?? 0) + 1;
  }
  const top = (m) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'bg'));
  return {
    recipes: all.length, status: count, lines, matched,
    entries: map.foods.length, foods: Object.keys(foods.foods).length, usedFoods: used.size,
    confirmed: map.foods.filter((e) => e.checked).length, reasons,
    noFood: top(noFood), noUnit: top(noUnit), blocking: top(blocking),
    unused: map.foods.filter((e) => !used.has(e.fdc)).flatMap((e) => e.names),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = report();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 1));
  else {
    console.log(`Хранителна стойност – покритие към ${new Date().toISOString().slice(0, 10)}`);
    console.log(`Рецепти с приблизителна оценка: ${r.status.ok}/${r.recipes}; без надеждна оценка: ${r.status.unreliable}/${r.recipes}; без нито един съпоставен ред: ${r.status.none}/${r.recipes}`);
    console.log(`Съпоставени редове: ${r.matched}/${r.lines}; записи в map.json: ${r.entries} (потвърдени от редактор: ${r.confirmed}/${r.entries}); записи в foods.json: ${r.foods}`);
    console.log(`Съществени причини (брой редове): ${JSON.stringify(r.reasons)}`);
    const n = process.argv.includes('--list') ? Infinity : 25;
    for (const [title, list] of [['Най-често спиращи оценката', r.blocking], ['Без запис (няма съпоставка)', r.noFood], ['Съпоставени, но без тегло за мярката', r.noUnit]]) console.log(`\n${title} (${list.length} различни):\n${list.slice(0, n).map(([k, v]) => `  ${v} × ${k}`).join('\n')}`);
  }
}
