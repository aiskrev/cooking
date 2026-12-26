// Съдържание: публикация, редакторски статус, доказателства, вероятни несъответствия между текст и кадър, близки рецепти.
// Сравнява се текст с текст. Файловата проверка не разпознава продукт в снимка и не го твърди.
import { productOf } from '../../../src/lib/shopping/needs.ts';
import { runScript } from '../run-script.mjs';
import { names, overlap, stem, words } from '../text.mjs';

const GENERIC = new Set(['като', 'стил', 'рецепта', 'домашен', 'домашна', 'традиционен', 'традиционна', 'класически', 'класическа', 'сос', 'крем', 'печен', 'печена', 'печени', 'печено'].map(stem));
const titleStems = (t) => new Set(words(t).filter((w) => w.length > 2).map(stem).filter((s) => !GENERIC.has(s)));
const jaccard = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
/** Мярка за близост на две рецепти: общи продукти (без обичайните в шкафа) и общи думи в заглавието */
export function profile(item) {
  const products = new Set(names(item.bg).map((i) => productOf(i.name)).filter((p) => p && !p.pantry).map((p) => p.key));
  return { slug: item.slug, title: item.bg.title ?? '', products, stems: titleStems(item.bg.title), category: item.bg.category };
}
export function closeness(a, b) {
  const p = jaccard(a.products, b.products), t = a.stems.size && b.stems.size ? jaccard(a.stems, b.stems) : 0;
  const close = (p >= 0.8 && a.products.size >= 4) || (p >= 0.55 && t >= 0.5) || (t >= 0.75 && Math.min(a.stems.size, b.stems.size) >= 2);
  return { products: p, title: t, close };
}
export function similarPairs(items) {
  const list = items.map(profile), out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const c = closeness(list[i], list[j]); if (c.close) out.push({ a: list[i], b: list[j], ...c }); }
  return out.sort((x, y) => y.products + y.title - x.products - x.title);
}
const pct = (n) => `${Math.round(n * 100)} %`;

export const checks = [
  {
    id: 'content-status', module: 'content', title: 'Публикация, статус и доказателства', scope: 'recipe',
    run({ slug, bg }, emit) {
      if (!bg) return;
      const live = (bg.publication ?? 'published') === 'published', { status, review } = bg;
      if (live && status === 'incomplete') emit({ code: 'incomplete-published', severity: 'error', certainty: 'proven', slug, cause: 'Непълна рецепта е публикувана', evidence: 'status: incomplete, publication: published', expected: 'непълната рецепта остава чернова', actual: 'показва се на сайта' });
      if (live && status === 'review' && !review) emit({ code: 'review-without-note', severity: 'warning', certainty: 'proven', slug, cause: 'Чака редакторска проверка, но страницата не го казва', evidence: 'status: review, review: false', expected: 'бележка на страницата (review: true) или друг статус', actual: 'без бележка' });
      if (status === 'verified' && !bg.context && !bg.source && !bg.sources?.length && !bg.origin?.sources?.length) emit({ code: 'verified-without-evidence', severity: 'warning', certainty: 'proven', slug, cause: 'Отбелязана е като проверена, без посочено доказателство', evidence: 'status: verified; няма бележка за произход или източник', expected: 'източник или бележка за произхода', actual: 'няма' });
      if (!live) emit({ code: 'not-published', severity: 'info', certainty: 'proven', slug, cause: bg.publication === 'archived' ? 'Рецептата е в архив' : 'Рецептата е чернова', evidence: `publication: ${bg.publication}`, expected: 'публикувана или нарочно скрита', actual: bg.publication });
    },
  },
  {
    id: 'content-captions', module: 'content', title: 'Текст на стъпката и подпис на кадъра', scope: 'recipe',
    run({ slug, bg }, emit) {
      (bg?.steps ?? []).forEach((s, i) => {
        const cap = bg.photos?.[s?.photo]?.caption; if (!cap) return;
        const o = overlap(cap, [s.title, s.text, s.cue].filter(Boolean).join(' '));
        if (o === 0 && words(cap).length >= 2) emit({ code: 'caption-mismatch', severity: 'info', certainty: 'suspect', slug, locus: `стъпка-${i + 1}`, edit: `/admin/recipes/${slug}/story`, cause: `Подписът на кадъра при стъпка ${i + 1} няма обща дума с текста ѝ`, evidence: `подпис „${cap}“; стъпка „${String(s.text).slice(0, 140)}“. Сравнени са само двата текста; какво има на снимката, се вижда с око`, expected: 'подписът описва същото действие', actual: 'нито една обща дума' });
      });
    },
  },
  {
    id: 'content-language', module: 'content', title: 'Език и стил', scope: 'global',
    async run(ctx, emit) {
      const { data } = await runScript(ctx, 'scripts/check-language-style.mjs', [ctx.contentDir]);
      for (const msg of data) {
        const m = /^([a-z0-9-]+) \[(bg|en)\] ?([\w.]*):? ?(.*)$/.exec(msg);
        emit(m ? { code: 'style', severity: 'warning', certainty: 'proven', lang: m[2], slug: m[1], locus: m[3] || m[4].slice(0, 60), cause: m[4], evidence: `${m[3] || 'текст'}: ${m[4]}`, expected: 'еднакъв запис и конкретен текст (docs/BG_EN_EDITORIAL_AUDIT.md)', actual: m[4] }
          : { code: 'tag-translation', severity: 'warning', certainty: 'proven', locus: msg.slice(0, 80), cause: msg, evidence: 'scripts/check-language-style.mjs', expected: 'един български етикет за един английски', actual: msg });
      }
      return { checked: ctx.items().length };
    },
  },
  {
    id: 'content-publish', module: 'content', title: 'Последно публикуване', scope: 'global', needs: [],
    run(ctx, emit) {
      const p = ctx.env.publish; if (!p) return { skipped: 'няма история на публикуването (идва от администрацията)' };
      if (!p.ok) emit({ code: 'publish-failed', severity: 'error', certainty: 'proven', locus: 'last', edit: '/admin/publish', cause: 'Последното публикуване не е успяло; сайтът е с предишната версия', evidence: p.error || 'без подробности', expected: 'успешно публикуване', actual: 'неуспешно' });
      return { checked: 1 };
    },
  },
  {
    id: 'content-similar', module: 'content', title: 'Близки рецепти за редакторско решение', scope: 'global',
    async run(ctx, emit) {
      const items = ctx.published();
      for (const { a, b, products, title } of similarPairs(items)) {
        const common = [...a.products].filter((k) => b.products.has(k)).map((k) => k.replace(/^x:/, ''));
        emit({ code: 'similar-recipes', severity: 'info', certainty: 'suspect', slug: a.slug, locus: b.slug, cause: `„${a.title}“ и „${b.title}“ са много близки`, evidence: `общи продукти ${pct(products)} (${common.slice(0, 8).join(', ')}), общи думи в заглавието ${pct(title)}; другата рецепта: /admin/recipes/${b.slug}/edit`, expected: 'редактор решава: остават и двете, обединяват се или едната се насочва към другата', actual: 'две публикувани рецепти; нищо не се изтрива автоматично' });
        await ctx.tick();
      }
      return { checked: items.length };
    },
  },
];
