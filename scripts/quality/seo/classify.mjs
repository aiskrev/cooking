// Класификация на адресите: кое се индексира и защо. Адресите идват от src/i18n/index.ts, за да важи и за новите страници.
import fs from 'node:fs';
import path from 'node:path';

/** Маршрутите и личните страници от src/i18n/index.ts (файлът не може да се внесе направо от Node заради JSON и пътища без разширение) */
export function loadRoutes(appDir) {
  const src = fs.readFileSync(path.join(appDir, 'src/i18n/index.ts'), 'utf8');
  const block = /routeSegments = \{([\s\S]*?)\n\} as const/.exec(src)?.[1] ?? '', of = (l) => Object.fromEntries([...(new RegExp(`\\n  ${l}: \\{([\\s\\S]*?)\\n  \\}`).exec(block)?.[1] ?? '').matchAll(/(\w+): '([^']+)'/g)].map((m) => [m[1], m[2]]));
  const segments = { bg: of('bg'), en: of('en') }, privateRoutes = [...(/privateRoutes: RouteKey\[\] = \[([^\]]*)\]/.exec(src)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
  if (!Object.keys(segments.bg).length || !Object.keys(segments.en).length || !privateRoutes.length) throw new Error('src/i18n/index.ts: маршрутите не се разчитат');
  return { segments, privateRoutes, byPath: Object.fromEntries(['bg', 'en'].map((l) => [l, new Map(Object.entries(segments[l]).map(([k, v]) => [v, k]))])) };
}

export const CLASSES = {
  home: { label: 'Начало', index: true, why: 'главна страница на езика' },
  recipe: { label: 'Рецепта', index: true, why: 'самостоятелно съдържание' },
  list: { label: 'Каталог', index: true, why: 'един адрес, филтрите са параметри' },
  archive: { label: 'Архив (категория или етикет)', index: true, why: 'подбор от рецепти с постоянен адрес' },
  guide: { label: 'Продукт или техника', index: true, why: 'страница само при достатъчно данни от рецептите' },
  search: { label: 'Търсене', index: true, why: 'индексира се само празната форма; резултатите са ?q=… с canonical към нея' },
  page: { label: 'Страница', index: true, why: 'постоянна страница' },
  private: { label: 'Лична или служебна', index: false, why: 'лични списъци, дневници, профил и вход' },
  params: { label: 'Адрес с параметри (филтри, търсене)', index: false, why: 'безкрайни комбинации; canonical към чистия адрес' },
  technical: { label: 'Служебен адрес', index: false, why: 'корен, грешка 404, инсталация на приложението' },
  data: { label: 'Данни (JSON, емисии, карта)', index: false, why: 'не е страница; не влиза в картата на сайта' },
  unknown: { label: 'Непознат адрес', index: false, why: 'няма правило – добавете маршрут в src/i18n/index.ts' },
};

/** Адрес → { cls, route, lang, slug, index, why }. Приема път или пълен адрес. */
export function classify(input, routes) {
  const u = new URL(input, 'http://x'), p = u.pathname, out = (cls, x = {}) => ({ cls, lang: /^\/(bg|en)\//.exec(p)?.[1] ?? '', route: '', slug: '', index: CLASSES[cls].index, why: CLASSES[cls].why, ...x });
  if (p === '/' || p.startsWith('/404') || p.startsWith('/app/')) return out('technical');
  if (/\.(?:json|xml|txt|webmanifest)$/.test(p) || /^\/(?:mobile|pagefind|_astro|brand|api|admin)\//.test(p)) return out('data');
  const [lang, seg, slug, ...rest] = p.split('/').filter(Boolean);
  if (!['bg', 'en'].includes(lang) || rest.length) return out('unknown');
  if (u.search) return { ...out('params'), route: seg ? routes.byPath[lang].get(seg) ?? '' : '' };
  if (!seg) return out('home');
  const route = routes.byPath[lang].get(seg);
  if (!route) return out('unknown');
  const x = { route, slug: slug ?? '' };
  if (routes.privateRoutes.includes(route)) return out('private', x);
  if (route === 'recipes') return out(slug ? 'recipe' : 'list', x);
  if (route === 'categories' || route === 'tags') return out(slug ? 'archive' : 'list', x);
  if (route === 'products' || route === 'techniques') return out(slug ? 'guide' : 'list', x);
  return out(route === 'search' ? 'search' : 'page', x);
}
