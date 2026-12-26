// Снимки: липси, нарушен ред, повтарящи се файлове, вероятно сходни кадри, различна корица, връзки към стъпки.
// Проверяват се файлове, имена, ред и отпечатъци. Нищо тук не разпознава какво има на снимката.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const list = (a) => a.length > 6 ? `${a.slice(0, 6).join(', ')} и още ${a.length - 6}` : a.join(', ');
const bits = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export const distance = (a, b) => bits(a[0] ^ b[0]) + bits(a[1] ^ b[1]);
/** dHash 8×8: [горните 32 бита, долните 32]. Равна снимка (почти без контраст) не се сравнява. */
export async function dhash(sharp, file) {
  const px = await sharp(file, { failOn: 'none' }).resize(9, 8, { fit: 'fill' }).greyscale().raw().toBuffer(), h = [0, 0];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (px[y * 9 + x] < px[y * 9 + x + 1]) h[y >> 2] |= 1 << ((y & 3) * 8 + x);
  return h;
}
const flat = (h) => { const n = bits(h[0]) + bits(h[1]); return n < 8 || n > 56; };

export const checks = [
  {
    id: 'photos-steps', module: 'photos', title: 'Ред, корица и връзки към стъпки', scope: 'recipe',
    run({ slug, bg, en }, emit, ctx) {
      if (!bg) return;
      const files = ctx.photos(slug).map((p) => p.file), meta = bg.photos ?? {}, steps = bg.steps ?? [], live = (bg.publication ?? 'published') === 'published';
      if (!files.length) { emit({ code: 'no-photos', severity: live ? 'warning' : 'info', certainty: 'proven', slug, cause: 'Рецептата няма снимки', evidence: 'папката photos/ е празна или липсва', expected: 'поне една снимка', actual: '0 файла' }); return; }
      if (!bg.cover) emit({ code: 'cover-not-set', severity: 'warning', certainty: 'proven', slug, cause: 'Няма избрана заглавна снимка', evidence: `полето cover липсва; показва се първият файл ${files[0]}`, expected: 'изрично избрана заглавна снимка', actual: 'взема се първата по име' });
      if (en && (bg.cover ?? null) !== (en.cover ?? null)) emit({ code: 'cover-differs', severity: 'error', certainty: 'proven', slug, cause: 'Корицата на двата езика е различна', evidence: `index.md: ${bg.cover ?? 'няма'}; index.en.md: ${en.cover ?? 'няма'}`, expected: 'една и съща заглавна снимка', actual: 'две различни' });
      // ред: повторен номер или част от снимките без номер
      const order = files.map((f) => [f, meta[f]?.order]).filter(([, o]) => o !== undefined), by = new Map();
      for (const [f, o] of order) by.set(o, [...(by.get(o) ?? []), f]);
      const twice = [...by].filter(([, f]) => f.length > 1);
      if (twice.length) emit({ code: 'order-duplicate', severity: 'warning', certainty: 'proven', slug, cause: 'Две снимки са с един и същ номер в реда', evidence: twice.map(([o, f]) => `${o}: ${f.join(', ')}`).join('; '), expected: 'различен номер за всяка снимка', actual: `${twice.length} повторени номера` });
      if (order.length && order.length < files.length) { const no = files.filter((f) => meta[f]?.order === undefined); emit({ code: 'order-partial', severity: 'warning', certainty: 'proven', slug, cause: 'Част от снимките нямат номер в реда', evidence: list(no), expected: 'всички снимки с номер (или нито една)', actual: `${no.length} без номер – отиват накрая` }); }
      // стъпките трябва да вървят напред и в поредицата от снимки; пренареждането може да е умишлено
      const seq = steps.map((s, i) => ({ step: i + 1, file: s?.photo, o: meta[s?.photo]?.order })).filter((x) => x.o !== undefined), back = seq.filter((x, i) => i && x.o < seq[i - 1].o);
      if (back.length) emit({ code: 'order-against-steps', severity: 'info', certainty: 'suspect', slug, cause: 'Редът на снимките в поредицата не следва стъпките', evidence: seq.map((x) => `стъпка ${x.step} → кадър ${x.o}`).join(', '), expected: 'кадрите на стъпките се нареждат напред', actual: `връщане назад при ${back.map((x) => `стъпка ${x.step}`).join(', ')}` });
      steps.forEach((s, i) => {
        const n = /stapka-(\d+)/.exec(s?.photo ?? '')?.[1];
        if (n && Number(n) !== i + 1 && /stapka-(\d+)/.test(steps[Number(n) - 1]?.photo ?? 'stapka-0')) emit({ code: 'step-name-mismatch', severity: 'info', certainty: 'suspect', slug, locus: `стъпка-${i + 1}`, cause: `Стъпка ${i + 1} ползва файл, наречен за стъпка ${n}`, evidence: s.photo, expected: `файл за стъпка ${i + 1}`, actual: `името казва стъпка ${n}` });
      });
      const without = steps.map((s, i) => (s?.photo ? 0 : i + 1)).filter(Boolean);
      if (without.length && without.length < steps.length) emit({ code: 'steps-without-photo', severity: 'info', certainty: 'proven', slug, cause: 'Има стъпки без кадър', evidence: `стъпки ${list(without)}`, expected: 'кадър към всяка стъпка, където помага', actual: `${without.length} от ${steps.length} стъпки са без кадър` });
    },
  },
  {
    id: 'photos-duplicates', module: 'photos', title: 'Повтарящи се файлове', scope: 'global',
    async run(ctx, emit) {
      const bySize = new Map(); let n = 0;
      for (const { slug } of ctx.items()) for (const p of ctx.photos(slug)) { n++; bySize.set(p.size, [...(bySize.get(p.size) ?? []), `${slug}/${p.file}`]); }
      ctx.stats.photos = n;
      const groups = [...bySize.values()].filter((g) => g.length > 1); let k = 0;
      for (const g of groups) {
        const bySha = new Map();
        for (const id of g) { const [slug, file] = id.split('/'), sha = createHash('sha256').update(fs.readFileSync(path.join(ctx.contentDir, slug, 'photos', file))).digest('hex'); ctx.stats.photosRead++; bySha.set(sha, [...(bySha.get(sha) ?? []), id]); }
        for (const [sha, ids] of bySha) if (ids.length > 1) { const [slug] = ids[0].split('/'), one = ids.every((x) => x.startsWith(`${slug}/`)); emit({ code: 'duplicate-file', severity: 'warning', certainty: 'proven', slug, locus: sha.slice(0, 16), edit: '/admin/duplicates', cause: one ? 'Един и същ файл е качен повече от веднъж в рецептата' : 'Един и същ файл е в няколко рецепти', evidence: `SHA-256 ${sha.slice(0, 16)}…: ${list(ids)}`, expected: 'всяка снимка е отделен файл', actual: `${ids.length} еднакви файла` }); }
        ctx.progress(++k, groups.length); await ctx.tick();
      }
      return { checked: n };
    },
  },
  {
    id: 'photos-similar', module: 'photos', title: 'Вероятно сходни кадри', scope: 'global', deep: true,
    async run(ctx, emit) {
      const { default: sharp } = await import('sharp'); sharp.concurrency(1);
      const all = ctx.items().flatMap(({ slug }) => ctx.photos(slug).map((p) => ({ slug, ...p, id: `${slug}/${p.file}` }))), old = ctx.cache.old?.photos ?? {}, next = ctx.cache.next.photos;
      ctx.stats.photos = all.length; let at = 0, done = 0, broken = 0;
      const work = async () => {
        while (at < all.length) {
          const p = all[at++], was = old[p.id];
          if (was && was[0] === p.size && was[1] === p.mtimeMs) p.h = [was[2], was[3]];
          else { try { p.h = await dhash(sharp, path.join(ctx.contentDir, p.slug, 'photos', p.file)); ctx.stats.photosRead++; } catch (e) { broken++; emit({ code: 'unreadable-photo', severity: 'error', certainty: 'proven', slug: p.slug, locus: p.file, cause: 'Снимката не може да се отвори', evidence: `${p.file}: ${String(e.message).slice(0, 160)}`, expected: 'четим файл със снимка', actual: 'повреден или непознат формат' }); } }
          if (p.h) next[p.id] = [p.size, p.mtimeMs, ...p.h];
          ctx.progress(++done, all.length); await ctx.tick();
        }
      };
      await Promise.all(Array.from({ length: ctx.threads ?? 4 }, work));
      const ok = all.filter((p) => p.h && !flat(p.h));
      for (let i = 0; i < ok.length; i++) {
        if (i % 200 === 0) await ctx.tick();
        for (let j = i + 1; j < ok.length; j++) {
          const a = ok[i], b = ok[j], same = a.slug === b.slug, d = distance(a.h, b.h);
          if (d > (same ? 4 : 2) || (d === 0 && a.size === b.size)) continue; // еднаквите файлове са в „Повтарящи се файлове“
          emit({ code: same ? 'similar-frames' : 'similar-frames-across', severity: same ? 'info' : 'warning', certainty: 'suspect', slug: a.slug, locus: same ? `${a.file}+${b.file}` : `${a.file}+${b.id}`, cause: same ? 'Два кадъра в рецептата изглеждат почти еднакви' : 'Почти еднакъв кадър има и в друга рецепта', evidence: `${same ? a.file : a.id} и ${same ? b.file : b.id}; разлика ${d} от 64 (отпечатък на яркостта, не разпознаване на продукти)`, expected: 'различни кадри', actual: 'вероятно един и същ кадър' });
        }
      }
      return { checked: all.length - broken };
    },
  },
];
