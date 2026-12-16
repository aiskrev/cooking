// Превод между полетата на eBag и нашите. Точните имена на параметрите се четат от самия eBag (tools/list) при работа;
// непозната схема → грешка „schema“ и нищо не се изпраща (никога не се гадае при промяна на количката).
import { EbagError } from './client.mjs';

const LANG = ['language', 'lang', 'locale'], PID = ['product_id', 'id', 'productId'];
const ARGS = {
  search_products: { query: ['query', 'q', 'search', 'search_query', 'text', 'term', 'keyword'], limit: ['page_size', 'limit', 'per_page', 'size', 'count'], language: LANG },
  get_product: { id: PID, language: LANG },
  get_cart: { language: LANG },
  update_cart_item: { id: PID, action: ['action', 'operation', 'op'], quantity: ['quantity', 'qty', 'amount'], unit: ['unit', 'unit_type', 'quantity_unit'], language: LANG },
};
const NEEDED = { search_products: ['query'], get_product: ['id'], get_cart: [], update_cart_item: ['id', 'action', 'quantity'] };

const variants = (spec) => [spec, ...(spec?.anyOf ?? spec?.oneOf ?? [])];
const typesOf = (spec) => variants(spec).map((x) => x?.type).flat().filter(Boolean);
const enumOf = (spec) => variants(spec).find((x) => Array.isArray(x?.enum))?.enum ?? null;

/** От tools/list → как се казват параметрите на всеки от четирите инструмента */
export function readSchemas(tools) {
  const out = {};
  for (const [name, args] of Object.entries(ARGS)) {
    const schema = tools.find((t) => t?.name === name)?.inputSchema;
    if (!schema) throw new EbagError('schema', `липсва ${name}`);
    const props = schema.properties ?? {}, map = {};
    for (const [ours, names] of Object.entries(args)) { const hit = names.find((n) => Object.hasOwn(props, n)); if (hit) map[ours] = { name: hit, spec: props[hit] ?? {} }; }
    const missing = NEEDED[name].filter((k) => !map[k]);
    const unknown = (schema.required ?? []).filter((k) => !Object.values(map).some((m) => m.name === k));
    if (missing.length || unknown.length) throw new EbagError('schema', `${name}: ${[...missing, ...unknown].join(', ').slice(0, 80)}`);
    out[name] = map;
  }
  const actions = enumOf(out.update_cart_item.action.spec);
  if (actions && !actions.includes('set')) throw new EbagError('schema', 'update_cart_item: set');
  return out;
}

/** Нашите параметри → параметрите на eBag, с типа от схемата */
export function buildArgs(schemas, tool, values) {
  const out = {};
  for (const [k, v] of Object.entries(values)) {
    const m = schemas[tool][k];
    if (!m || v === undefined || v === null) continue;
    const types = typesOf(m.spec), allowed = enumOf(m.spec), numeric = types.includes('integer') || types.includes('number');
    if (allowed && !allowed.includes(v)) { if (k === 'language') continue; throw new EbagError('schema', `${tool}.${k}`); }
    if (k === 'limit') out[m.name] = Math.min(v, Number(m.spec.maximum) || v);
    else if (types.includes('string') && !numeric) out[m.name] = String(v);
    else if (numeric && !types.includes('string') && typeof v === 'string' && /^\d+$/.test(v)) out[m.name] = Number(v);
    else out[m.name] = v;
  }
  return out;
}

const first = (o, keys) => { for (const k of keys) if (o?.[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]; return undefined; };
const num = (v) => {
  if (v && typeof v === 'object') v = first(v, ['amount', 'value', 'current', 'price', 'eur', 'EUR']);
  if (typeof v === 'string') v = v.replace(/[^\d.,-]/g, '').replace(',', '.');
  const n = typeof v === 'number' ? v : v === undefined || v === null || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : undefined;
};
const text = (v, max = 200) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : undefined);

const UNITS = { 'кг': ['g', 1000], kg: ['g', 1000], 'гр': ['g', 1], 'г': ['g', 1], g: ['g', 1], 'л': ['ml', 1000], l: ['ml', 1000], 'мл': ['ml', 1], ml: ['ml', 1], cl: ['ml', 10], 'бр': ['pcs', 1], pcs: ['pcs', 1] };
/** „2x250 г“, „1,5 л“, „10 бр.“ → { dim, n } */
export function parsePack(s) {
  if (typeof s !== 'string') return null;
  const m = /(?:(\d+)\s*[xх×]\s*)?(\d+(?:\.\d+)?)\s*(кг|kg|гр|г|g|мл|ml|cl|л|l|бр|pcs)(?![а-яa-z])/.exec(s.toLowerCase().replace(/(\d),(\d)/g, '$1.$2'));
  if (!m) return null;
  const [dim, k] = UNITS[m[3]], n = Number(m[1] ?? 1) * Number(m[2]) * k;
  return n > 0 ? { dim, n } : null;
}

/** Продукт от eBag → нашият вид; null, ако няма номер и име */
export function product(raw, base) {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw.product && typeof raw.product === 'object' ? raw.product : raw;
  const id = first(p, ['id', 'product_id', 'productId']), name = text(first(p, ['name', 'title', 'product_name', 'name_bg']));
  if ((typeof id !== 'number' && typeof id !== 'string') || !/^[\w-]{1,40}$/.test(String(id)) || !name) return null;
  const packText = text(first(p, ['unit_weight_text', 'pack', 'package', 'pack_size', 'weight_text', 'size', 'net_quantity', 'quantity_text', 'unit_text']), 60);
  const unitRaw = String(first(p, ['unit', 'unit_type', 'sale_unit', 'quantity_unit']) ?? '').toLowerCase();
  const unit = /^(kg|кг|kilogram)/.test(unitRaw) || first(p, ['is_weighted', 'sold_by_weight']) === true ? 'kg' : 'pcs';
  const limits = p.quantity_limits ?? p.limits ?? p;
  const pos = (v, d) => { const n = num(v); return n !== undefined && n > 0 ? n : d; };
  const step = pos(first(limits, ['step', 'quantity_step', 'qty_step']), unit === 'kg' ? 0.1 : 1);
  const avail = first(p, ['is_available', 'available', 'in_stock', 'availability', 'stock_status']);
  let url = null;
  try { const u = new URL(String(first(p, ['url', 'link', 'product_url', 'web_url']) ?? ''), base); if (u.origin === base && u.pathname.length > 1) url = u.href; } catch { /* без връзка */ }
  return {
    id: String(id), name, pack: packText ?? null, size: unit === 'kg' ? { dim: 'g', n: 1000 } : parsePack(packText) ?? parsePack(name),
    price: num(first(p, ['price', 'current_price', 'price_eur', 'final_price'])) ?? null, unit, step,
    min: pos(first(limits, ['min', 'min_quantity', 'quantity_min']), step), max: pos(first(limits, ['max', 'max_quantity', 'quantity_max']), null),
    available: avail === undefined ? true : typeof avail === 'string' ? !/out|unavail|none|изчерп|няма/i.test(avail) : typeof avail === 'number' ? avail > 0 : avail === true,
    url,
  };
}

function listIn(r) {
  if (Array.isArray(r)) return r;
  for (const k of ['products', 'items', 'results', 'cart_items', 'data', 'lines']) if (Array.isArray(r?.[k])) return r[k];
  for (const k of ['cart', 'data', 'result']) if (r?.[k] && typeof r[k] === 'object') { const x = listIn(r[k]); if (x) return x; }
  return null;
}
export function products(result, base) {
  const list = listIn(result);
  if (!list) throw new EbagError('schema', 'списък с продукти');
  const out = list.map((x) => product(x, base)).filter(Boolean);
  if (list.length && !out.length) throw new EbagError('schema', 'продукт');
  return out;
}

export function cart(result, base) {
  const list = listIn(result);
  if (!list) throw new EbagError('schema', 'количка');
  const items = list.map((x) => {
    const p = product(x, base), q = num(first(x, ['quantity', 'qty', 'amount', 'cart_quantity']));
    // ред без разпознат продукт или количество: количката не може да се покаже вярно, затова се спира
    if (!p || q === undefined || q < 0) throw new EbagError('schema', 'ред в количката');
    return { id: p.id, name: p.name, pack: p.pack, unit: p.unit, quantity: q, price: p.price };
  });
  const c = result?.cart && typeof result.cart === 'object' ? result.cart : result;
  return { items, total: num(first(c ?? {}, ['total', 'total_price', 'grand_total', 'products_total', 'subtotal'])) ?? null };
}
