// Проблемите от проверката на качеството: еднакъв вид за командния ред, CI и администрацията. Без зависимости.
import { createHash } from 'node:crypto';

export const MODULES = {
  recipes: 'Рецепти', photos: 'Снимки', translations: 'Преводи', content: 'Съдържание', seo: 'SEO и връзки',
  mobile: 'Мобилен каталог', performance: 'Производителност', features: 'Нови функции',
};
export const SEVERITIES = { error: 'Грешка', warning: 'Предупреждение', info: 'За сведение' };
/** Доказана грешка: правилото и данните стигат. Съмнение: решава човек. */
export const CERTAINTY = { proven: 'Доказана грешка', suspect: 'Съмнение' };
export const SEVERITY_ORDER = Object.keys(SEVERITIES);

const clip = (v, n = 600) => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const part = (v) => { const s = String(v ?? '').normalize('NFC').toLowerCase().replace(/[\s/]+/g, '_').slice(0, 200); return s.length > 80 ? s.slice(0, 60) + '~' + createHash('sha256').update(s).digest('hex').slice(0, 10) : s || '-'; };

/** Стабилен ключ: зависи от мястото, не от текста на съобщението и не от броя на останалите проблеми. */
export const issueKey = ({ module, code, lang, slug, url, locus }) => [module, code, lang || '-', slug || (url ? url.replace(/^\/|\/$/g, '').replaceAll('/', '.') : '') || '-', ...(locus === undefined || locus === '' ? [] : [locus])].map(part).join('/');

/** Прави проблем и отказва непълен: без причина, доказателство, очаквано и реално няма какво да се поправя. */
export function makeIssue(check, x) {
  const i = {
    check, module: x.module, code: x.code, severity: x.severity, certainty: x.certainty, lang: x.lang ?? '', slug: x.slug ?? '', url: x.url ?? '',
    cause: clip(x.cause, 300), evidence: clip(x.evidence), expected: clip(x.expected, 300), actual: clip(x.actual, 300), edit: x.edit ?? editLink(x),
  };
  for (const k of ['cause', 'evidence', 'expected', 'actual']) if (!i[k]) throw new Error(`Проверка „${check}“ (${x.code}): липсва ${k}`);
  if (!MODULES[i.module] || !SEVERITIES[i.severity] || !CERTAINTY[i.certainty] || !/^[a-z0-9-]+$/.test(i.code ?? '')) throw new Error(`Проверка „${check}“: непознат модул, тежест, вид или код (${i.module}, ${i.severity}, ${i.certainty}, ${i.code})`);
  if (!['', 'bg', 'en'].includes(i.lang)) throw new Error(`Проверка „${check}“: непознат език „${i.lang}“`);
  return { key: issueKey({ ...x }), ...i };
}

/** Къде в администрацията се поправя: превод, снимки, рецепта, категории… Само вътрешни адреси. */
export function editLink({ slug, lang, module, code }) {
  if (!slug) return module === 'photos' ? '/admin/duplicates' : module === 'content' && /tag|category/.test(code ?? '') ? '/admin/categories' : '';
  if (module === 'translations' || (lang === 'en' && module !== 'photos')) return `/admin/recipes/${slug}/translation`;
  return module === 'photos' ? `/admin/recipes/${slug}/story` : `/admin/recipes/${slug}/edit`;
}

/** Едно място = един проблем. Повторните находки се събират в доказателството на първата. */
export function collect(list) {
  const map = new Map();
  for (const i of list) {
    const a = map.get(i.key);
    if (!a) { map.set(i.key, i); continue; }
    if (SEVERITY_ORDER.indexOf(i.severity) < SEVERITY_ORDER.indexOf(a.severity)) a.severity = i.severity;
    if (!a.evidence.includes(i.evidence)) a.evidence = clip(`${a.evidence}; ${i.evidence}`);
  }
  return [...map.values()].sort(byImportance);
}
export const byImportance = (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || (a.certainty === b.certainty ? 0 : a.certainty === 'proven' ? -1 : 1) || a.module.localeCompare(b.module) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

export const countBy = (issues, k) => issues.reduce((o, i) => ({ ...o, [i[k]]: (o[i[k]] ?? 0) + 1 }), {});
export const summary = (issues) => ({ total: issues.length, severity: countBy(issues, 'severity'), certainty: countBy(issues, 'certainty'), module: countBy(issues, 'module') });
