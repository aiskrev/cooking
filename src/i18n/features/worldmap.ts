// Текстовете на „Кулинарна карта на света“ (F11).
import { texts } from './text.ts';

export const tWorld = texts({
  bg: {
    'title': 'Кулинарна карта на света', 'eyebrow': 'Кухни', 'toCategories': 'Всички кухни и категории',
    'description': 'Изберете държава или кухня на картата на света и вижте рецептите от нея. Картата има и пълен списък с търсене и филтри.',
    'lead': 'Изберете кухня от картата или от списъка под нея. Кухнята и държавата не са едно и също: някои кухни са общи за цял регион.',
    'note': 'Очертанията са опростени и служат само за ориентиране. Границите следват данните на Natural Earth (обществено достояние) и не изразяват становище по спорни територии.',
    'filters': 'Търсене и филтри', 'q': 'Търсене по кухня или държава', 'part': 'Част от света', 'part.all': 'Всички',
    'part.europe': 'Европа', 'part.asia': 'Азия', 'part.africa': 'Африка', 'part.americas': 'Америка', 'part.oceania': 'Океания',
    'kind': 'Вид', 'kind.all': 'Всички', 'kind.country': 'Кухня на държава', 'kind.region': 'Кухня на културен регион', 'reset': 'Изчистете',
    'found.one': 'Намерена е {n} кухня.', 'found.other': 'Намерени са {n} кухни.', 'none': 'Няма кухня, която да отговаря на търсенето. Изчистете филтрите, за да видите всички.',
    'map': 'Карта на света', 'mapHelp': 'Със стрелките се местите между държавите, с Enter избирате, с плюс и минус увеличавате, с 0 връщате целия свят.',
    'zoomIn': 'Увеличете', 'zoomOut': 'Намалете', 'zoomReset': 'Целият свят', 'loading': 'Картата се зарежда…',
    'failed': 'Картата не се зареди. Списъкът по-долу работи напълно.', 'retry': 'Опитайте отново',
    'legend': 'Държавите с рецепти са защриховани и имат точка. Избраната е с дебел пунктиран контур и квадратен знак.',
    'list': 'Списък на кухните', 'selected': 'Избрана кухня', 'isSelected': 'избрана', 'show': 'Покажете на картата', 'country': 'Държава', 'countries': 'Държави',
    'region': 'Културен регион', 'region.scandinavia': 'Скандинавия', 'region.asia': 'Азия', 'noCountry': 'Без посочена държава: кухнята е само в списъка.',
    'recipes': 'Рецептите', 'allRecipes': 'Вижте всички с филтри', 'choose': 'Тази държава има повече от една кухня:', 'clear': 'Без избор',
  },
  en: {
    'title': 'World food map', 'eyebrow': 'Cuisines', 'toCategories': 'All cuisines and categories',
    'description': 'Choose a country or cuisine on the world map and see its recipes. The map also comes with a full list with search and filters.',
    'lead': 'Choose a cuisine on the map or in the list below it. A cuisine and a country are not the same thing: some cuisines belong to a whole region.',
    'note': 'The outlines are simplified and only meant for orientation. Borders follow Natural Earth data (public domain) and do not express a view on disputed territories.',
    'filters': 'Search and filters', 'q': 'Search by cuisine or country', 'part': 'Part of the world', 'part.all': 'All',
    'part.europe': 'Europe', 'part.asia': 'Asia', 'part.africa': 'Africa', 'part.americas': 'The Americas', 'part.oceania': 'Oceania',
    'kind': 'Type', 'kind.all': 'All', 'kind.country': 'National cuisine', 'kind.region': 'Cuisine of a cultural region', 'reset': 'Clear',
    'found.one': '{n} cuisine found.', 'found.other': '{n} cuisines found.', 'none': 'No cuisine matches your search. Clear the filters to see them all.',
    'map': 'World map', 'mapHelp': 'Use the arrow keys to move between countries, Enter to choose, plus and minus to zoom and 0 for the whole world.',
    'zoomIn': 'Zoom in', 'zoomOut': 'Zoom out', 'zoomReset': 'Whole world', 'loading': 'Loading the map…',
    'failed': 'The map did not load. The list below works in full.', 'retry': 'Try again',
    'legend': 'Countries with recipes are hatched and marked with a dot. The chosen one has a thick dashed outline and a square marker.',
    'list': 'List of cuisines', 'selected': 'Chosen cuisine', 'isSelected': 'chosen', 'show': 'Show on the map', 'country': 'Country', 'countries': 'Countries',
    'region': 'Cultural region', 'region.scandinavia': 'Scandinavia', 'region.asia': 'Asia', 'noCountry': 'No country assigned: this cuisine is in the list only.',
    'recipes': 'The recipes', 'allRecipes': 'See them all with filters', 'choose': 'This country has more than one cuisine:', 'clear': 'Clear the choice',
  },
});
export type WorldKey = keyof (typeof tWorld.dict)['bg'];
