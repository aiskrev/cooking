// Езикова проверка на рецептите (BG/EN): единен запис на градусите, липса на клишета и
// един етикет на български за един и същ английски етикет.
// Не променя нищо; код ≠ 0 при грешка. Влиза в `npm run check`.
//   node scripts/check-language-style.mjs [папка-с-рецепти] [--json <файл>]
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(process.argv[2] || 'src/content/recipes');

// Клишета, които не казват нищо за конкретното ястие (виж docs/BG_EN_EDITORIAL_AUDIT.md).
const CLICHES = {
  bg: /неустоим|майсторски клас|симфони[яи] от вкусове|експлозия от вкусове|ново ниво|ще впечатли|перфектно за всеки/i,
  en: /irresistible|masterclass|symphony of|bursting with|culinary masterpiece|sure to impress|perfect for any occasion|next level|mouth-?watering/i,
};

const read = (file) => {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  return m ? { text, data: YAML.parse(m[1]) } : null;
};

// Текстовите полета без произхода на снимките и източника (там има собствени имена, напр. „Мишлен щрих“).
const prose = (data) => {
  const out = [];
  const walk = (key, value) => {
    if (typeof value === 'string') out.push([key, value]);
    else if (Array.isArray(value)) value.forEach((v, i) => walk(`${key}.${i}`, v));
    else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walk(`${key}.${k}`, v));
  };
  for (const [k, v] of Object.entries(data)) {
    if (['photos', 'translation', 'context', 'provenance', 'date', 'updated', 'cover'].includes(k)) continue;
    walk(k, v);
  }
  return out;
};

const errors = [];
const enFromBg = new Map(); // английски етикет → множество български етикети

for (const slug of fs.readdirSync(root).sort()) {
  const dir = path.join(root, slug);
  if (!fs.statSync(dir).isDirectory()) continue;
  const bg = fs.existsSync(path.join(dir, 'index.md')) ? read(path.join(dir, 'index.md')) : null;
  const en = fs.existsSync(path.join(dir, 'index.en.md')) ? read(path.join(dir, 'index.en.md')) : null;

  // Латински букви, скрити в български думи (визуално еднакви с кирилицата: a, e, o, c…) – чупят търсенето и сортирането.
  if (bg) {
    for (const line of bg.text.split('\n')) {
      if (/^\s*(provenance|context|sourceName):/.test(line)) continue;
      const mixed = line.match(/[^\s"'(),;:.!?–—-]*(?:[а-яА-Я][A-Za-z]|[A-Za-z][а-яА-Я])[^\s"'(),;:.!?–—-]*/);
      if (mixed && !/^(https?:|www\.)/.test(mixed[0])) errors.push(`${slug} [bg]: латинска буква в българска дума „${mixed[0]}“`);
    }
  }

  for (const [lang, rec] of [['bg', bg], ['en', en]]) {
    if (!rec) continue;
    for (const field of ['description', 'intro']) {
      const v = String(rec.data[field] ?? '').trim();
      if (v && !/[.!?…"”“)»]$/.test(v)) errors.push(`${slug} [${lang}] ${field}: текстът свършва по средата на изречението („…${v.slice(-30)}“)`);
    }
    for (const [key, value] of prose(rec.data)) {
      if (/\d°\s?[CС]/.test(value)) errors.push(`${slug} [${lang}] ${key}: градусите се пишат с интервал („180 °C“)`);
      const hit = value.match(CLICHES[lang]);
      if (hit) errors.push(`${slug} [${lang}] ${key}: клише „${hit[0]}“ – опишете конкретния вкус, текстура или техника`);
    }
  }

  if (bg && en) {
    const a = bg.data.tags || [];
    const b = en.data.tags || [];
    a.forEach((tag, i) => {
      if (!b[i]) return;
      if (!enFromBg.has(b[i])) enFromBg.set(b[i], new Map());
      const bySlug = enFromBg.get(b[i]);
      if (!bySlug.has(tag)) bySlug.set(tag, slug);
    });
  }
}

for (const [enTag, bgTags] of enFromBg) {
  if (bgTags.size > 1) {
    errors.push(`етикет „${enTag}“ се получава от няколко български етикета (${[...bgTags.keys()].join(', ')}) – изберете един`);
  }
}

if (process.argv.includes('--json')) fs.writeFileSync(process.argv[process.argv.indexOf('--json') + 1], JSON.stringify(errors));
if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\nЕзикова проверка: ${errors.length} грешки`);
  process.exit(1);
}
console.log('Езикова проверка: градуси, клишета и етикети – без грешки');
