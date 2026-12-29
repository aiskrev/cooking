// Текстовете на „Кулинарна карта на България“ (F12).
import { texts } from './text.ts';

export const tBg = texts({
  bg: {
    'title': 'Кулинарна карта на България', 'worldmap': 'Кулинарна карта на света', 'toCategories': 'Всички кухни и категории',
    'description': 'Родопите, Тракия, Шоплукът, Добруджа, Пиринският край, Странджа, Северозападът и Черноморието: продукти, техники, ястия и източници.',
    'lead': 'Осем кулинарни области с техните продукти, техники и ястия. Изберете област от картата или от списъка.',
    'note': 'Областите са приблизителни и ориентировъчни. Това не са административни или исторически граници, а формите на картата са схематични.',
    'outline': 'Контур: Natural Earth (обществено достояние).', 'map': 'Карта на кулинарните области', 'list': 'Области', 'all': 'Към картата',
    'eyebrow': 'Ориентировъчна кулинарна област', 'products': 'Продукти', 'techniques': 'Техники', 'dishes': 'Ястия, записани в източниците', 'recipes': 'Рецепти от сайта',
    'empty': 'Все още няма рецепта, чиято връзка с тази област да е потвърдена от редактор.',
    'kind.traditional': 'Традиционни рецепти', 'kind.variant': 'Регионални варианти', 'kind.interpretation': 'Авторски интерпретации',
    'kinds': 'Рецептите са свързани с областта след преглед от редактор и са разделени на традиционни, регионални варианти и авторски интерпретации.',
    'sources': 'Източници', 'checked': 'проверено на {date}',
    'unknown': 'Неуточнен произход', 'unknownLead': 'Български рецепти, за които няма потвърдена от редактор връзка с определена област. Това не значи, че нямат произход – само че не сме го потвърдили.',
    'unknownNone': 'Всички български рецепти вече имат потвърдена област.',
  },
  en: {
    'title': 'Food map of Bulgaria', 'worldmap': 'World food map', 'toCategories': 'All cuisines and categories',
    'description': 'The Rhodopes, Thrace, Shopluk, Dobrudzha, the Pirin region, Strandzha, the North-West and the Black Sea coast: produce, techniques, dishes and sources.',
    'lead': 'Eight food regions with their produce, techniques and dishes. Choose a region on the map or in the list.',
    'note': 'The regions are approximate and meant for orientation only. They are not administrative or historical borders, and the shapes on the map are schematic.',
    'outline': 'Outline: Natural Earth (public domain).', 'map': 'Map of the food regions', 'list': 'Regions', 'all': 'Back to the map',
    'eyebrow': 'Approximate food region', 'products': 'Produce', 'techniques': 'Techniques', 'dishes': 'Dishes recorded in the sources', 'recipes': 'Recipes on this site',
    'empty': 'No recipe has an editor-confirmed link to this region yet.',
    'kind.traditional': 'Traditional recipes', 'kind.variant': 'Regional variants', 'kind.interpretation': 'Our own interpretations',
    'kinds': 'Recipes are linked to the region after review by an editor and are split into traditional recipes, regional variants and our own interpretations.',
    'sources': 'Sources', 'checked': 'checked on {date}',
    'unknown': 'Origin not specified', 'unknownLead': 'Bulgarian recipes without an editor-confirmed link to a particular region. It does not mean they have no origin, only that we have not confirmed one.',
    'unknownNone': 'Every Bulgarian recipe already has a confirmed region.',
  },
});
export type BgKey = keyof (typeof tBg.dict)['bg'];
