// Рецепти: количества, единици, порции, времена, вероятно пропуснати или неизползвани продукти.
// Първата проверка е самият scripts/validate-recipes.mjs – същият, който спира публикуването.
import { canonUnit } from '../../../src/lib/kitchen/units.ts';
import { runScript } from '../run-script.mjs';
import { mentioned, methodText, missingProducts, names, words } from '../text.mjs';

// Съобщение на валидатора → [израз, код, модул, вид, очаквано, место]. Непознато съобщение остава с код other, за да не се губи.
const V = [
  [/^дублирано заглавие „(.*?)“/, 'duplicate-title', 'recipes', 'proven', 'всяка рецепта има различно заглавие'],
  [/^(невалиден адрес|дублирани папки|липсва index\.md|няма frontmatter|невалиден YAML)/, 'unreadable', 'recipes', 'proven', 'папката е с валиден адрес и четим index.md'],
  [/^няма (съставки|стъпки)/, 'empty-recipe', 'recipes', 'proven', 'рецептата има съставки и стъпки'],
  [/^невалидни порции/, 'servings', 'recipes', 'proven', 'цяло число порции от 1 нагоре'],
  [/^невалидно време „(\w+)“/, 'time', 'recipes', 'proven', 'цяло число минути от 0 до 20160'],
  [/^(стъпка \d+): невалидно време/, 'time', 'recipes', 'proven', 'цяло число минути от 0 до 20160'],
  [/^нулево време/, 'zero-time', 'recipes', 'proven', 'подготовката и готвенето общо са над 0 минути'],
  [/без посочена вътрешна температура/, 'core-temperature', 'recipes', 'suspect', 'стъпките казват безопасна вътрешна температура или ясен признак, че месото е готово'],
  [/^описанието е над 240/, 'description-long', 'content', 'proven', 'описание до 240 знака'],
  [/^съдържа „(.*?)“/, 'placeholder', 'content', 'proven', 'в рецептата няма заместващ текст'],
  [/^(съставка без име|празна съставка)/, 'empty-ingredient', 'recipes', 'proven', 'всеки ред има име на продукт'],
  [/^невалидно количество при „(.*?)“/, 'amount', 'recipes', 'proven', 'положително число'],
  [/^вероятно липсва алерген „(.*?)“/, 'allergen', 'recipes', 'suspect', 'полето „алергени“ съдържа всеки алерген, който е съставка'],
  [/^(стъпка \d+) без текст/, 'empty-step', 'recipes', 'proven', 'всяка стъпка има текст'],
  [/^(стъпка \d+): липсва файл/, 'step-photo-missing', 'photos', 'proven', 'посочената снимка съществува в photos/'],
  [/^една снимка е използвана в повече/, 'photo-in-two-steps', 'photos', 'proven', 'всяка снимка е към една стъпка'],
  [/^посочен файл липсва: (.*)$/, 'photo-missing', 'photos', 'proven', 'посочената снимка съществува в photos/'],
  [/^снимката (\S+) няма alt/, 'photo-no-alt', 'photos', 'proven', 'всяка снимка има описание (alt)'],
  [/^твърде кратък alt за (.*)$/, 'photo-short-alt', 'photos', 'proven', 'описание поне 5 знака'],
  [/^в photos: има запис за липсващ файл (.*)$/, 'photo-record-orphan', 'photos', 'proven', 'записите в photos: отговарят на файлове'],
  [/^регистърът на произхода .*? файл (\S+)/, 'manifest-orphan', 'photos', 'proven', 'manifest.json описва само налични файлове'],
  [/^липсва произход за (.*)$/, 'photo-no-origin', 'photos', 'proven', 'за всяка снимка е записано откъде е'],
  [/^(\S.*) прилича на колаж/, 'photo-collage', 'photos', 'suspect', 'отделни кадри, не колаж'],
  [/^няма manifest\.json/, 'manifest-missing', 'photos', 'proven', 'manifest.json описва произхода на снимките'],
  [/^една и съща изходна снимка е използвана на няколко места: (.*)$/, 'same-source-photo', 'photos', 'suspect', 'всеки кадър е от отделна изходна снимка'],
];
export function fromValidator([severity, slug, msg]) {
  const v = V.find(([re]) => re.test(msg)), m = v ? v[0].exec(msg) : null;
  const locus = m?.[1] ?? (v ? '' : msg.slice(0, 80));
  return { module: v?.[2] ?? 'recipes', code: v?.[1] ?? 'other', severity, certainty: v?.[3] ?? (severity === 'error' ? 'proven' : 'suspect'), lang: 'bg', slug: slug === '*' ? '' : slug, locus: v?.[1] === 'duplicate-title' ? '' : locus, cause: msg, evidence: `scripts/validate-recipes.mjs: ${msg}`, expected: v?.[4] ?? 'валидаторът на рецептите минава без забележка', actual: msg };
}

const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const LIMIT = { g: 1200, ml: 1500, tbsp: 6, tsp: 6, clove: 12, pcs: 12, sprig: 15, leaf: 30, slice: 8, bunch: 2, head: 2, pinch: 6 };
const HOT = ['Печене', 'Запичане', 'Варене', 'Задушаване', 'Пържене', 'Къкрене', 'Бавно готвене', 'Гриловане', 'Сувид'];
/** Чакане в часове или дни от текста на стъпка: „за 12 часа“, „поне 2 денонощия“ → минути на най-краткото посочено */
export const longWait = (t) => Math.max(0, ...[...String(t ?? '').matchAll(/(\d+)(?:\s*[–-]\s*\d+)?\s*(час(?:а|ове)?|денонощи[ея]|дни)(?![а-я])/gi)].map((m) => Number(m[1]) * (/^час/i.test(m[2]) ? 60 : 1440)));
// Срок за съхранение или бъдещо поднасяне не е време за готвене
const STORAGE = /съхран|издържа|трае|хладилник до|до \d+ (?:дни|часа)|предишния ден|предварително|замраз/i;

export const checks = [
  {
    id: 'recipes-validator', module: 'recipes', also: ['photos', 'content'], title: 'Валидатор на рецептите', scope: 'global',
    async run(ctx, emit) {
      const { data } = await runScript(ctx, 'scripts/validate-recipes.mjs', [ctx.contentDir]);
      const hidden = new Set(ctx.items().filter((i) => i.bg && (i.bg.publication ?? 'published') !== 'published').map((i) => i.slug));
      for (const f of data.found) { const x = fromValidator(f); emit(hidden.has(x.slug) && x.severity === 'warning' ? { ...x, severity: 'info' } : x); }
      return { checked: data.recipes };
    },
  },
  {
    id: 'recipes-amounts', module: 'recipes', title: 'Количества, единици и порции', scope: 'recipe',
    run({ slug, bg }, emit) {
      if (!bg) return;
      const seen = new Map(), servings = bg.servings;
      for (const i of names(bg)) {
        const where = `съставки, група ${i.gi + 1}, ред ${i.ii + 1}`, unit = canonUnit(i.unit), row = [i.amount, i.unit, i.name].filter((x) => x !== undefined && x !== '').join(' ');
        if (i.unit && !unit) emit({ code: 'unknown-unit', severity: 'warning', certainty: 'proven', lang: 'bg', slug, locus: `${i.name}:${i.unit}`, cause: `Непозната мерна единица „${i.unit}“ при „${i.name}“`, evidence: `${where}: „${row}“; общият речник е src/lib/kitchen/units.ts`, expected: 'единица от общия речник, за да се преизчислява и събира в списъка за пазаруване', actual: `„${i.unit}“` });
        else if (i.unit && !(i.amount > 0)) emit({ code: 'unit-without-amount', severity: 'warning', certainty: 'proven', lang: 'bg', slug, locus: i.name, cause: `Единица без количество при „${i.name}“`, evidence: `${where}: „${row}“`, expected: 'число пред единицата или ред без единица', actual: `„${i.unit}“ без число` });
        // „300“ + „г кисело мляко“: единицата е останала в името и не се преизчислява и превежда
        const glued = i.amount > 0 && !i.unit && /^(г|гр|кг|мл|л|с\. ?л\.|ч\. ?л\.)\s+(?=\S)/i.exec(i.name)?.[1];
        if (glued) emit({ code: 'unit-in-name', severity: 'warning', certainty: 'proven', lang: 'bg', slug, locus: i.name, cause: `Мерната единица „${glued}“ е част от името на съставката`, evidence: `${where}: количество ${i.amount}, единица няма, име „${i.name}“`, expected: `единица „${glued}“ в своето поле`, actual: `име „${i.name}“` });
        if (i.amount > 0 && unit && !glued && servings >= 1) {
          const per = i.amount * unit[1] / servings;
          if (per > LIMIT[unit[0]]) emit({ code: 'amount-outlier', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, locus: i.name, cause: `Необичайно голямо количество „${i.name}“ за порция`, evidence: `${where}: „${row}“ за ${servings} порции`, expected: `най-много около ${LIMIT[unit[0]]} ${i.unit || 'бр.'} на порция`, actual: `${num(per)} на порция` });
        }
        const same = `${i.gi}|${i.name.toLowerCase().trim()}|${i.unit ?? ''}`;
        if (i.name && seen.has(same)) emit({ code: 'duplicate-ingredient', severity: 'info', certainty: 'suspect', lang: 'bg', slug, locus: i.name, cause: `„${i.name}“ е два пъти в една група`, evidence: `${where} и ред ${seen.get(same)}`, expected: 'един ред за продукт в групата', actual: 'два реда с еднаква единица' });
        seen.set(same, i.ii + 1);
      }
      if (servings > 24) emit({ code: 'servings-outlier', severity: 'info', certainty: 'suspect', lang: 'bg', slug, cause: 'Необичайно много порции', evidence: `servings: ${servings}`, expected: 'до 24 порции или бройката е наистина за парчета', actual: `${servings} порции` });
    },
  },
  {
    id: 'recipes-times', module: 'recipes', title: 'Времена', scope: 'recipe',
    run({ slug, bg }, emit) {
      if (!bg) return;
      const { prepTime: p = 0, cookTime: c = 0, restTime: r = 0 } = bg, total = p + c + r, steps = bg.steps ?? [], sum = steps.reduce((n, s) => n + (s?.time ?? 0), 0);
      if (sum > total * 1.1 + 5) emit({ code: 'step-times-exceed-total', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, cause: 'Таймерите на стъпките са повече от общото време', evidence: `сбор на стъпките ${sum} мин; подготовка ${p} + готвене ${c} + почивка ${r} = ${total} мин`, expected: 'общото време покрива стъпките (или стъпките вървят едновременно)', actual: `${sum - total} мин повече` });
      const methods = bg.method ?? [], hot = methods.find((m) => HOT.includes(m));
      if (hot && c === 0) emit({ code: 'no-cook-time', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, cause: `Начинът е „${hot}“, а времето за готвене е 0`, evidence: `method: ${methods.join(', ')}; cookTime: 0`, expected: 'време за готвене над 0 минути', actual: '0 минути' });
      if (!hot && methods.includes('Без готвене') && c > 0) emit({ code: 'cook-time-without-cooking', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, cause: '„Без готвене“, а има време за готвене', evidence: `method: ${methods.join(', ')}; cookTime: ${c}`, expected: '0 минути готвене или друг начин', actual: `${c} минути` });
      steps.forEach((s, i) => {
        const text = String(s?.text ?? ''), w = longWait(text.split(/(?<=[.!?])\s+/).filter((x) => !STORAGE.test(x)).join(' '));
        if (w >= 60 && w > total) emit({ code: 'wait-not-in-total', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, locus: `стъпка-${i + 1}`, cause: `Стъпка ${i + 1} иска по-дълго чакане от общото време на рецептата`, evidence: `„${text.match(/[^.!?]*\d+[^.!?]*(?:час|денонощ|дни)[^.!?]*/i)?.[0]?.trim() ?? text.slice(0, 160)}“`, expected: `времето за почивка включва ${w} мин`, actual: `общо ${total} мин` });
      });
    },
  },
  {
    id: 'recipes-products', module: 'recipes', title: 'Продукти и стъпки', scope: 'recipe',
    run({ slug, bg }, emit) {
      if (!bg?.steps?.length) return;
      const text = methodText(bg), tokens = words(text), unused = [];
      for (const i of names(bg)) if (i.name && mentioned(i, text, tokens) === 'no') unused.push(i);
      for (const i of unused) emit({ code: 'unused-ingredient', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, locus: i.name, cause: `„${i.name}“ не се споменава в приготвянето`, evidence: `съставки, група ${i.gi + 1}, ред ${i.ii + 1}; търсено в стъпките, подготовката, съветите и поднасянето`, expected: 'всеки продукт от списъка участва в стъпка', actual: 'нито дума от името не се среща' });
      for (const m of missingProducts(bg)) emit({ code: 'missing-ingredient', severity: 'warning', certainty: 'suspect', lang: 'bg', slug, locus: m.product.key, cause: `„${m.product.bg}“ е в стъпките, а липсва в списъка`, evidence: `стъпка ${m.step}: „…${m.phrase}…“`, expected: 'всеки продукт от стъпките е в списъка със съставки', actual: 'няма такъв ред' });
    },
  },
];
