import { texts } from './text';
import type { Department } from '../../lib/shopping/departments';

const DEPT: Record<'bg' | 'en', Record<Department, string>> = {
  bg: { produce: 'Плодове, зеленчуци и подправки на стрък', meat: 'Месо и колбаси', fish: 'Риба и морски дарове', dairy: 'Мляко, сирене и яйца', bakery: 'Хляб и тесто', dry: 'Брашно, ориз, паста и бобови', nuts: 'Ядки и сушени плодове', spices: 'Сухи подправки', oils: 'Олио, оцет и сосове', jars: 'Консерви и буркани', sweet: 'Захар и сладкарство', drinks: 'Вино и напитки', other: 'Друго', water: 'Вода и лед' },
  en: { produce: 'Fruit, vegetables and fresh herbs', meat: 'Meat and charcuterie', fish: 'Fish and seafood', dairy: 'Milk, cheese and eggs', bakery: 'Bread and dough', dry: 'Flour, rice, pasta and pulses', nuts: 'Nuts and dried fruit', spices: 'Dried spices', oils: 'Oils, vinegars and sauces', jars: 'Tins and jars', sweet: 'Sugar and baking', drinks: 'Wine and drinks', other: 'Other', water: 'Water and ice' },
};
export const departmentName = (l: 'bg' | 'en', d: Department): string => DEPT[l][d];

export const tShop = texts({
  bg: {
    'view.label': 'Изглед на списъка', 'view.recipes': 'По рецепти', 'view.total': 'Общо',
    'total.note': 'Еднаквите продукти са събрани от точните количества в рецептите. Продукти без точно количество и с различни мерки са на отделни редове.',
    'copy': 'Копирай', 'share': 'Сподели', 'shared': 'Списъкът е споделен.', 'copied': 'Списъкът е копиран.', 'copiedInstead': 'Този браузър няма споделяне. Списъкът е копиран – поставете го където искате.', 'copyFail': 'Браузърът не позволява копиране.', 'nothingLeft': 'Всичко е отметнато – няма какво да се копира.',
    'portions.one': 'За {n} порция', 'portions.other': 'За {n} порции', 'less': 'По-малко порции: {title}', 'more': 'Повече порции: {title}',
    'again': '{n}. партида', 'remove': 'Премахни рецептата', 'removed': 'Рецептата „{title}“ е премахната.',
    'manual.title': 'Добавени от вас', 'manual.label': 'Добавете продукт', 'manual.placeholder': 'Например: кафе, салфетки', 'manual.add': 'Добави', 'manual.added': 'Добавено: {text}.', 'manual.empty': 'Напишете какво да добавим.', 'manual.full': 'Списъкът побира до 200 продукта, добавени от вас.', 'manual.del': 'Изтрий', 'manual.deleted': 'Изтрито: {text}.',
    'details': 'Подробности: {name}', 'from': 'За {title}', 'left': 'Купени {got}, остават {left}', 'byRecipes': 'По рецептите: {text}',
    'edit': 'Поправи', 'edit.label': 'Текст на реда', 'edit.save': 'Запази', 'edit.cancel': 'Откажи', 'edit.reset': 'Върни както е в рецептите', 'edited': 'Редът е поправен.', 'reset': 'Редът отново е както в рецептите.',
    'hide': 'Скрий', 'hidden': 'Скрито: {name}.', 'hidden.title': 'Скрити редове', 'restore': 'Покажи отново', 'restored': 'Отново в списъка: {name}.',
    'undo': 'Отмени', 'undone': 'Върнато.', 'cleared': 'Списъкът е изчистен.', 'confirmClear': 'Да изчистя ли целия списък?',
    'nostore': 'Браузърът не позволява запис. Промените се пазят само докато страницата е отворена.',
    'empty.total': 'Списъкът е празен. Отворете рецепта и натиснете „Добави в списъка за пазаруване“ или напишете продукт по-горе.',
    'swap': 'вместо {name}',
    'tools.updated': 'Рецептата вече е в списъка. Обновихме я {portions}, без повторения.', 'tools.portions.one': 'за {n} порция', 'tools.portions.other': 'за {n} порции',
    'tools.batch': 'Добави още една партида', 'tools.batched': 'Добавена е още една партида {portions}.', 'tools.offline': 'Няма връзка и списъкът не е променен. Опитайте отново.',
  },
  en: {
    'view.label': 'List view', 'view.recipes': 'By recipe', 'view.total': 'Combined',
    'total.note': 'Identical ingredients are added up from the exact amounts in the recipes. Ingredients without an exact amount, or in different units, stay on separate lines.',
    'copy': 'Copy', 'share': 'Share', 'shared': 'The list has been shared.', 'copied': 'The list has been copied.', 'copiedInstead': 'This browser cannot share. The list has been copied, so you can paste it anywhere.', 'copyFail': 'The browser does not allow copying.', 'nothingLeft': 'Everything is ticked, so there is nothing to copy.',
    'portions.one': 'For {n} serving', 'portions.other': 'For {n} servings', 'less': 'Fewer servings: {title}', 'more': 'More servings: {title}',
    'again': 'batch {n}', 'remove': 'Remove recipe', 'removed': '“{title}” has been removed.',
    'manual.title': 'Added by you', 'manual.label': 'Add an item', 'manual.placeholder': 'For example: coffee, napkins', 'manual.add': 'Add', 'manual.added': 'Added: {text}.', 'manual.empty': 'Type what you would like to add.', 'manual.full': 'You can add up to 200 items of your own.', 'manual.del': 'Delete', 'manual.deleted': 'Deleted: {text}.',
    'details': 'Details: {name}', 'from': 'For {title}', 'left': '{got} bought, {left} to go', 'byRecipes': 'From the recipes: {text}',
    'edit': 'Edit', 'edit.label': 'Text of this line', 'edit.save': 'Save', 'edit.cancel': 'Cancel', 'edit.reset': 'Back to the recipe amount', 'edited': 'The line has been changed.', 'reset': 'The line is back to the recipe amount.',
    'hide': 'Hide', 'hidden': 'Hidden: {name}.', 'hidden.title': 'Hidden lines', 'restore': 'Show again', 'restored': 'Back on the list: {name}.',
    'undo': 'Undo', 'undone': 'Restored.', 'cleared': 'The list has been cleared.', 'confirmClear': 'Clear the whole list?',
    'nostore': 'The browser does not allow saving. Your changes last only while this page is open.',
    'empty.total': 'The list is empty. Open a recipe and choose “Add to shopping list”, or type an item above.',
    'swap': 'instead of {name}',
    'tools.updated': 'This recipe is already on your list. We updated it {portions}, with nothing repeated.', 'tools.portions.one': 'for {n} serving', 'tools.portions.other': 'for {n} servings',
    'tools.batch': 'Add another batch', 'tools.batched': 'Another batch {portions} has been added.', 'tools.offline': 'There is no connection, so the list was not changed. Please try again.',
  },
});
