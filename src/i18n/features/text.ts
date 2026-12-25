// Текстове на отделна функция: { bg, en } в собствен файл, за да не тежат на страниците, които не я ползват (общите речници
// се изтеглят навсякъде). Английският трябва да има същите ключове – проверява го TypeScript и tests/feature-texts.test.mjs.
export type Lang = 'bg' | 'en';
export type Texts<K extends string> = Record<Lang, Record<K, string>>;
export type Params = Record<string, string | number>;

const RULES: Partial<Record<Lang, Intl.PluralRules>> = {};
const plural = (l: Lang, n: number) => ((RULES[l] ??= new Intl.PluralRules(l === 'bg' ? 'bg-BG' : 'en-GB')).select(n) === 'one' ? 'one' : 'other');

/** const tf = texts({ bg: {...}, en: {...} }); tf('bg', 'title', { n: 3 }); за число: ключове „x.one“ и „x.other“ и tf.n('bg', 'x', 3) */
export function texts<K extends string>(dict: Texts<K>) {
  const f = (l: Lang, key: K, params?: Params): string => {
    let s: string = dict[l][key] ?? dict.bg[key] ?? key;
    if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
  return Object.assign(f, { dict, n: (l: Lang, key: string, n: number, params: Params = {}) => f(l, `${key}.${plural(l, n)}` as K, { n, ...params }) });
}
