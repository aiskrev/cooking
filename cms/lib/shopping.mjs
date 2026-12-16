// Списъкът за пазаруване в профила: едно копие на профил, с номер на версията. Сливането става в браузъра (src/lib/shopping/merge.ts);
// сървърът приема запис само върху последната версия – иначе връща текущата, за да се слее наново.
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LOCALES = ['bg', 'en'];
const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const number = (v, max) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? v : undefined);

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
  const checked = Array.isArray(e.checked) ? [...new Set(e.checked.filter((i) => Number.isInteger(i) && i >= 0 && i < 120))].sort((a, b) => a - b) : [];
  if (checked.length) out.checked = checked;
  return out;
}

export function getShoppingList(ctx, userId) {
  const r = ctx.db.get('SELECT rev, data FROM shopping_lists WHERE user_id = ?', userId);
  return r ? { rev: r.rev, entries: JSON.parse(r.data) } : { rev: 0, entries: [] };
}

export function putShoppingList(ctx, userId, { rev, entries }) {
  if (!Number.isInteger(rev) || rev < 0 || !Array.isArray(entries)) return { status: 400, error: 'Невалидна заявка.' };
  if (entries.length > 60) return { status: 413, error: 'Списъкът е твърде голям.' };
  const clean = new Map();
  for (const e of entries) { const x = cleanEntry(e); if (x) clean.set(x.slug, x); }
  return ctx.db.tx(() => {
    const current = getShoppingList(ctx, userId);
    if (current.rev !== rev) return { status: 409, code: 'stale', error: 'Списъкът е променен от друго устройство.', current };
    const next = rev + 1, data = [...clean.values()];
    ctx.db.run('INSERT OR REPLACE INTO shopping_lists (user_id, rev, data, updated_at) VALUES (?, ?, ?, ?)', userId, next, JSON.stringify(data), Date.now());
    return { ok: true, rev: next, entries: data };
  });
}
