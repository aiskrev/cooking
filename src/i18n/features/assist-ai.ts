// Външният помощник в рецептата (F07). НЕПРЕГЛЕДАНИ текстове: показват се само при ENABLE_ASSIST=1; преди включване собственикът ги преглежда.
import { texts } from './text.ts';
export const tAssistAi = texts({
  bg: {
    'about': 'Отговорите се сглобяват по правила от текста на тази страница. Въпросът се изпраща извън сайта само ако натиснете „Попитайте и AI помощника“. Нищо не се записва.',
    'ask': 'Попитайте и AI помощника', 'ask.note': 'Въпросът Ви, текстът на рецептата, стъпката, порциите и избраните замени се изпращат до Anthropic (Claude). Не пишете лични данни.',
    'busy': 'Помощникът отговаря…', 'tag': 'Отговор от AI', 'warn': 'Съставен е от изкуствен интелект и може да греши. Проверете го в рецептата.',
    'facts': 'Цитирано от рецептата', 'calc': 'Сметнато от сайта', 'suggestions': 'Предложение на AI, извън рецептата', 'none': 'И AI помощникът не намери отговор в тази рецепта.',
    'fail': 'Помощникът не е достъпен в момента.', 'rules': 'Помощта по правила продължава да работи.', 'again': 'Опитай пак',
  },
  en: {
    'about': 'Answers are put together by fixed rules from the text on this page. Your question leaves the site only if you press “Ask the AI assistant too”. Nothing is saved.',
    'ask': 'Ask the AI assistant too', 'ask.note': 'Your question, the recipe text, the step, the servings and your swaps are sent to Anthropic (Claude). Please do not include personal details.',
    'busy': 'The assistant is answering…', 'tag': 'AI answer', 'warn': 'Written by artificial intelligence and may be wrong. Check it against the recipe.',
    'facts': 'Quoted from the recipe', 'calc': 'Worked out by the site', 'suggestions': 'AI suggestion, not part of the recipe', 'none': 'The AI assistant did not find an answer in this recipe either.',
    'fail': 'The assistant is not available right now.', 'rules': 'The rule-based help still works.', 'again': 'Try again',
  },
});
