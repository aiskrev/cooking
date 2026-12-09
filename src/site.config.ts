// Единно място за настройките на сайта. Сменете стойностите със свои.
// Видимите за посетителя текстове са по езици (bg е основният; en е превод). Останалите етикети са в src/i18n/ui/*.
import type { Locale } from './i18n';
import fs from 'node:fs';
import path from 'node:path';

// Настройки от администрацията (src/content/recipes/_site.json): само обикновен текст; липсваща/празна стойност = стойността по-долу.
const override: any = (() => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/content/recipes/_site.json'), 'utf8')); } catch { return {}; } })();
const ov = (v: unknown, d: string) => (typeof v === 'string' && v.trim() ? v.trim() : d);

const defaultSiteText: Record<Locale, { name: string; tagline: string; description: string }> = {
  bg: {
    name: 'Модерна кухня с Мишлен щрих',
    tagline: 'Традиционни вкусове. Съвременна техника.',
    description:
      'Модерна кухня с Мишлен щрих: традиционни рецепти и съвременни интерпретации с подробни обяснения на техниката и снимки на всяка стъпка.',
  },
  en: {
    name: 'Modern Cuisine with a Michelin Touch',
    tagline: 'Traditional flavours. Modern technique.',
    description:
      'Modern Bulgarian cuisine with a Michelin touch: traditional recipes and contemporary interpretations, with detailed technique explanations and a photo of every step.',
  },
};

export const siteText: Record<Locale, { name: string; tagline: string; description: string }> = {
  bg: { name: ov(override.bg?.name, defaultSiteText.bg.name), tagline: ov(override.bg?.tagline, defaultSiteText.bg.tagline), description: ov(override.bg?.description, defaultSiteText.bg.description) },
  en: { name: ov(override.en?.name, defaultSiteText.en.name), tagline: ov(override.en?.tagline, defaultSiteText.en.tagline), description: ov(override.en?.description, defaultSiteText.en.description) },
};

export const site = {
  // Автор за структурираните данни (schema.org) – еднакъв във всички езици. Сменете с реално име.
  author: ov(override.author, 'Модерна кухня с Мишлен щрих'),
  copyrightHolder: ov(override.copyrightHolder?.bg, 'Модерна кухня с Мишлен щрих'),
  // По подразбиране локалната версия е НЕиндексируема. За индексиране при бъдещо публикуване: INDEXABLE=1.
  noindex: process.env.INDEXABLE !== '1' && process.env.INDEXABLE !== 'true',
};

// Автор в структурираните данни (schema.org) на езика на страницата. Ако в администрацията е зададено лично име, то е еднакво за всички езици.
export const authorName: Record<Locale, string> = {
  bg: ov(override.author, 'Модерна кухня с Мишлен щрих'),
  en: ov(override.author, 'Modern Cuisine with a Michelin Touch'),
};

export const copyrightHolder: Record<Locale, string> = {
  bg: ov(override.copyrightHolder?.bg, 'Модерна кухня с Мишлен щрих'),
  en: ov(override.copyrightHolder?.en, 'Modern Cuisine with a Michelin Touch'),
};
