// Преводи: липсващи, остарели и непубликувани английски варианти; разлика в числата, единиците и стъпките.
// Правилата са в scripts/lib/translation.mjs – същите като при „translations:check“ и в редактора на превода.
import { checkPair, translationState } from '../../lib/translation.mjs';

// [израз, код, очаквано]; първата група е мястото
const M = [
  [/^общо поле „(\w+)“/, 'shared-field', 'еднаква стойност на двата езика'],
  [/^((?:ingredients|steps|photos)\.[^:]+?): (?:количеството|единица|„scale“|няма превод на мерната)/, 'units-numbers', 'същото количество и преведена единица'],
  [/^(steps\.\d+): (?:°C|минути|времето)/, 'numbers', 'същите градуси и минути в текста на двата езика'],
  [/^(ingredients|steps|mise|tips|mistakes|substitutions)(?:\.\d+)?: \d+/, 'count', 'еднакъв брой съставки и стъпки'],
  [/^(steps\.\d+(?:\.\w+)?): /, 'step', 'стъпката отговаря на българската'],
  [/^(ingredients\.\d+(?:\.\d+)?): /, 'ingredient', 'съставката отговаря на българската'],
  [/^(photos\.[^:]+): /, 'photo', 'снимката е описана на двата езика'],
  [/^снимките в/, 'photos', 'същите снимки на двата езика'], [/^липсваща снимка: (.*)$/, 'photo-missing', 'снимката съществува'],
  [/^(?:празен\/липсващ превод|има непреведен български текст|заместващ текст в|преводът съвпада с оригинала)[: ]+(.*)$/, 'untranslated', 'преведен текст'],
  [/^title: кирилица/, 'title-cyrillic', 'английско заглавие на латиница'], [/^няма превод в taxonomy\.json \((\w+\): „.*?)“/, 'taxonomy', 'терминът има превод в речника'],
  [/^(category|cuisine|difficulty|method|tags|allergens)/, 'taxonomy', 'терминът е по речника'],
];
export const translationIssue = (msg) => { const m = M.find(([re]) => re.test(msg)); return { code: m?.[1] ?? 'other', expected: m?.[2] ?? 'преводът отговаря на оригинала', locus: m ? m[0].exec(msg)[1] ?? '' : msg.slice(0, 80) }; };

export const checks = [
  {
    id: 'translations', module: 'translations', title: 'Английски превод', scope: 'recipe',
    run(item, emit, ctx) {
      const { slug, bg, en, error } = item, live = (bg?.publication ?? 'published') === 'published';
      if (error) { emit({ code: 'unreadable', severity: 'error', certainty: 'proven', lang: bg ? 'en' : 'bg', slug, cause: 'Файлът на рецептата не се чете', evidence: error, expected: 'валиден YAML в index.md и index.en.md', actual: error }); return; }
      if (!bg) return;
      if (!en) { emit({ code: 'missing', severity: live ? 'warning' : 'info', certainty: 'proven', lang: 'en', slug, cause: 'Няма английски превод', evidence: 'липсва index.en.md', expected: 'публикуван превод', actual: 'само на български' }); return; }
      const state = translationState(item), status = en.translation?.status ?? 'draft', shown = live && status === 'published';
      if (state === 'outdated') emit({ code: 'outdated', severity: shown ? 'warning' : 'info', certainty: 'proven', lang: 'en', slug, cause: 'Преводът е остарял: българският текст е променен след него', evidence: `sourceHash ${en.translation?.sourceHash} не е отпечатъкът на сегашния оригинал`, expected: 'превод по последния български текст', actual: `остарял${shown ? ' и публикуван' : ''}` });
      if (live && status !== 'published') emit({ code: 'unpublished', severity: 'warning', certainty: 'proven', lang: 'en', slug, cause: 'Има превод, но не е публикуван', evidence: `translation.status: ${status}`, expected: 'published', actual: status });
      const { errors, warnings } = checkPair(item, ctx.taxonomy(), { photoFiles: ctx.photos(slug).map((p) => p.file) });
      // корицата е отделна проверка при снимките; остарялото е вече отчетено
      for (const [msgs, severity] of [[errors, shown ? 'error' : 'warning'], [warnings, 'warning']]) for (const msg of msgs) {
        if (/„cover“/.test(msg) || /ОСТАРЯЛ/.test(msg)) continue;
        const t = translationIssue(msg);
        emit({ code: t.code, severity, certainty: severity === 'error' || msgs === errors ? 'proven' : 'suspect', lang: 'en', slug, locus: t.locus, cause: msg, evidence: `index.md срещу index.en.md: ${msg}`, expected: t.expected, actual: msg });
      }
    },
  },
];
