// Редът над заглавието на акцент: „Основни ястия · 1 ч 30 мин · средна“. Отделно, защото началната го дава и за рецептите, които идват на смяна.
import { formatMinutes, type Locale } from '../i18n';
import type { Recipe } from './recipes';

export const featureMeta = (locale: Locale, d: Recipe['data']): string =>
  [d.category, formatMinutes(locale, d.prepTime + d.cookTime + d.restTime), d.difficulty].filter(Boolean).join(' · ');
