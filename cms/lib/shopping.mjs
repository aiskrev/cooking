// Списъкът за пазаруване в профила: едно копие на профил, с номер на версията. Сливането става в браузъра (src/lib/shopping/merge.ts);
// сървърът приема запис само върху последната версия – иначе връща текущата, за да се слее наново.
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LOCALES = ['bg', 'en'];
const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const number = (v, max) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? v : undefined);
const BATCH = /^[\w.~-]+(~\d+|(:[\w.~-]+)+)$/; // партида: „slug~2“, „menu:2027-W01:mon“
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const safeKey = (k) => !!k && k.length <= 300 && k !== '__proto__' && str(k, 300) === k;
/** Партидата, към която е записът; старите записи нямат id и са по една на рецепта */
const batchOf = (e) => e.id ?? e.slug;

/** Само познатите полета, в граници; null – записът е негоден */
export function cleanEntry(e, now = Date.now()) {
  if (!e || typeof e !== 'object' || typeof e.slug !== 'string' || e.slug.length > 120 || !SLUG.test(e.slug)) return null;
  const lines = (a) => (Array.isArray(a) ? a.slice(0, 120).map((x) => str(x, 300)).filter(Boolean) : []);
  const out = { slug: e.slug, servings: number(e.servings, 99) ?? 1, titles: {}, items: lines(e.items), itemsByLang: {}, at: Math.min(number(e.at, 1e14) ?? now, now) };
  for (const l of LOCALES) {
    const t = str(e.titles?.[l], 200); if (t) out.titles[l] = t;
    const a = lines(e.itemsByLang?.[l]); if (a.length) out.itemsByLang[l] = a;
  }
  if (!out.items.length && !Object.keys(out.itemsByLang).length) return null;
  if (Array.isArray(e.raw)) {
    const raw = e.raw.slice(0, 120).map((r) => ({ n: str(r?.n, 200), ...(str(r?.e, 200) ? { e: str(r.e, 200) } : {}), ...(number(r?.a, 1e6) ? { a: r.a } : {}), ...(str(r?.u, 20) ? { u: str(r.u, 20) } : {}) })).filter((r) => r.n);
    if (raw.length) out.raw = raw;
  }
  // Записи от „Общо“: партида, произход, оригинални количества и купеното. По-старите страници не ги пращат.
  if (e.id !== undefined && e.id !== e.slug) { if (typeof e.id !== 'string' || e.id.length > 160 || !BATCH.test(e.id)) return null; out.id = e.id; }
  const label = Object.fromEntries(LOCALES.flatMap((l) => (str(e.label?.[l], 80) ? [[l, str(e.label[l], 80)]] : [])));
  if (Object.keys(label).length) out.label = label;
  if (out.raw && number(e.base, 99) && Array.isArray(e.lines) && e.lines.length === out.raw.length) {
    out.base = e.base;
    out.lines = e.lines.map((x) => ({
      i: Number.isInteger(x?.i) && x.i >= 0 && x.i < 300 ? x.i : 0, ...(number(x?.a, 1e6) ? { a: x.a } : {}), ...(str(x?.eu, 20) ? { eu: str(x.eu, 20) } : {}),
      ...(str(x?.o, 200) ? { o: str(x.o, 200) } : {}), ...(str(x?.eo, 200) ? { eo: str(x.eo, 200) } : {}), ...(x?.s ? { s: 1 } : {}),
      ...(str(x?.was?.bg, 200) ? { was: { bg: str(x.was.bg, 200), en: str(x.was.en, 200) || str(x.was.bg, 200) } } : {}),
    }));
  }
  if (isObj(e.got)) {
    const got = Object.entries(e.got).filter(([k, v]) => /^\d{1,3}$/.test(k) && Number(k) < 120 && number(v, 1e7)).slice(0, 120);
    if (got.length) out.got = Object.fromEntries(got);
  }
  const checked = Array.isArray(e.checked) ? [...new Set(e.checked.filter((i) => Number.isInteger(i) && i >= 0 && i < 120))].sort((a, b) => a - b) : [];
  if (checked.length) out.checked = checked;
  return out;
}

/** Ръчни, поправени и скрити редове: най-новите 200 от вид, само познатите полета (същите правила: src/lib/shopping/merge.ts) */
export function cleanExtra(x, now = Date.now()) {
  const pick = (o, one) => Object.fromEntries((isObj(o) ? Object.entries(o) : []).filter(([k, v]) => safeKey(k) && isObj(v)).map(([k, v]) => [k, one(v, Math.min(number(v.at, 1e14) ?? 0, now))]).sort((a, b) => b[1].at - a[1].at).slice(0, 200));
  return {
    v: 1,
    m: pick(x?.m, (r, at) => (r.x || !str(r.t, 200) ? { x: 1, at } : { t: str(r.t, 200), ...(r.d ? { d: 1 } : {}), at })),
    e: pick(x?.e, (r, at) => ({ ...(str(r.t, 200) ? { t: str(r.t, 200) } : {}), ...(r.h ? { h: 1 } : {}), at })),
  };
}

// Ръчните редове са последен елемент { extra } в същия масив: без промяна в базата, а стара версия на сайта ги пропуска, защото нямат рецепта.
const split = (data) => { const last = data.at(-1); return isObj(last?.extra) && !last.slug ? { entries: data.slice(0, -1), extra: last.extra } : { entries: data }; };
export function getShoppingList(ctx, userId) {
  const r = ctx.db.get('SELECT rev, data FROM shopping_lists WHERE user_id = ?', userId);
  return r ? { rev: r.rev, ...split(JSON.parse(r.data)) } : { rev: 0, entries: [] };
}

export function putShoppingList(ctx, userId, { rev, entries, extra }) {
  if (!Number.isInteger(rev) || rev < 0 || !Array.isArray(entries)) return { status: 400, error: 'Невалидна заявка.' };
  if (entries.length > 60) return { status: 413, error: 'Списъкът е твърде голям.' };
  const clean = new Map();
  for (const e of entries) { const x = cleanEntry(e); if (x) clean.set(batchOf(x), x); }
  return ctx.db.tx(() => {
    const current = getShoppingList(ctx, userId);
    if (current.rev !== rev) return { status: 409, code: 'stale', error: 'Списъкът е променен от друго устройство.', current };
    // страница отпреди ръчните редове не ги праща: остават, каквито са
    const next = rev + 1, list = [...clean.values()], more = extra === undefined ? current.extra : cleanExtra(extra), keep = more && (Object.keys(more.m).length || Object.keys(more.e).length);
    const data = keep ? [...list, { extra: more }] : list;
    ctx.db.run('INSERT OR REPLACE INTO shopping_lists (user_id, rev, data, updated_at) VALUES (?, ?, ?, ?)', userId, next, JSON.stringify(data), Date.now());
    return { ok: true, rev: next, entries: list, ...(keep ? { extra: more } : {}) };
  });
}
