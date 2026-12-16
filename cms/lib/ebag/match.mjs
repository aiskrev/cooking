// Подреждане на намерените продукти за една съставка и изчисляване на броя опаковки. Окончателният избор е на потребителя.
import { needIn } from '../../../src/lib/shopping/needs.ts';

const words = (s) => s.toLowerCase().replace(/[^а-яa-zà-ÿ0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
const stem = (w) => (w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
// стоки, които съдържат името на продукта, но не са той
const OTHER = /чипс|снакс|бонбон|вафл|сладолед|шампоан|сапун|душ гел|крем за|балсам за|паста за зъби|почист|препарат|за кучета|за котки|храна за|бебешк|напитк|сироп|чай |дъвк|свещ|аромат|подправка за|с вкус|пълнеж|сандвич|пица|салата|готов|десерт|бисквит|кроасан|кекс|сок /;

/** 0–1: каква част от търсените думи са в името, с предимство за първата */
export function relevance(query, name) {
  const q = words(query).map(stem), n = words(name);
  if (!q.length) return 0;
  let got = 0, all = 0;
  q.forEach((w, i) => { const k = i === 0 ? 2 : 1; all += k; if (n.some((x) => x.startsWith(w))) got += k; });
  let score = got / all;
  if (OTHER.test(` ${name.toLowerCase()} `) && !OTHER.test(` ${query.toLowerCase()} `)) score *= 0.5;
  // „Краве масло“ преди „Бисквити с краве масло“: търсената дума е близо до началото
  if (n.findIndex((x) => x.startsWith(q[0])) > 2) score *= 0.85;
  return score;
}

export const clean = (v) => Math.round(v * 1000) / 1000;

/** Количество за количката според нужното; basis: 'fit' – изчислено; 'one' – най-малкото, защото нужното не може да се сравни с опаковката */
export function quantityFor(need, p) {
  const want = p.size ? needIn(need, p.size.dim) : null;
  const direct = !p.size && p.unit === 'pcs' && need.g === undefined && need.ml === undefined && need.pcs !== undefined ? need.pcs : null;
  let q = p.min, basis = 'one';
  if (want !== null && want > 0) { q = want / p.size.n; basis = 'fit'; } else if (direct) { q = direct; basis = 'fit'; }
  // до 5 % под нужното е приемливо – не се купува втора опаковка заради няколко грама
  const tolerance = p.unit === 'kg' || basis === 'one' ? 1 : 0.95;
  let qty = Math.max(Math.ceil(clean((q * tolerance) / p.step)) * p.step, p.min), capped = false;
  if (p.max && qty > p.max) { qty = Math.floor(clean(p.max / p.step)) * p.step; capped = true; }
  return { quantity: clean(qty), basis, capped, covers: want !== null && want > 0 ? Math.round((qty * p.size.n / want) * 100) : null };
}

/** Най-много limit предложения, най-подходящото първо. remembered – номер на продукта от предишен избор. */
export function rank(need, list, remembered = null, limit = 6) {
  const seen = new Set();
  const rows = list.filter((p) => !seen.has(p.id) && seen.add(p.id)).map((p) => {
    const fit = quantityFor(need, p);
    return { ...p, ...fit, score: relevance(need.q, p.name), cost: p.price === null ? Infinity : p.price * fit.quantity };
  });
  // излишъкът е важен само при голяма разлика: 1 кг канела за 2 г
  const waste = (r) => (r.covers === null ? 1 : r.covers > 1000 ? 2 : r.covers > 300 ? 1 : 0);
  const cheaper = (a, b) => (a.cost === b.cost ? 0 : a.cost < b.cost ? -1 : 1);
  rows.sort((a, b) => Number(b.id === remembered) - Number(a.id === remembered) || Number(b.available) - Number(a.available)
    || Math.round(b.score * 10) - Math.round(a.score * 10) || waste(a) - waste(b) || cheaper(a, b));
  // sure – добро съвпадение и налично: може да се предложи отметнато
  return rows.slice(0, limit).map(({ cost, score, ...r }) => ({ ...r, sure: r.available && (score >= 0.66 || r.id === remembered) }));
}

/** Валидно ли е избраното количество за този продукт (стъпка, най-малко, най-много) */
export function validQuantity(q, p) {
  if (typeof q !== 'number' || !Number.isFinite(q) || q <= 0 || q > 999) return false;
  const k = q / p.step;
  return Math.abs(k - Math.round(k)) < 1e-6 && q >= p.min - 1e-9 && (!p.max || q <= p.max + 1e-9);
}
