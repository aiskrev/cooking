// Регистър на световните кухни: файл _cuisines.json в папката със съдържанието (до рецептите). Той е ЕДИНСТВЕНИЯТ източник на принадлежност
// към кухня за статичния сайт (src/lib/discovery.ts го чете при сглобяване), затова няма противоречащи съпоставяния.
// Кухните са отделен модул – не са категории (категорията е вид ястие, кухнята е произход).
import fs from 'node:fs';
import path from 'node:path';

export const FILE = '_cuisines.json';
const fileOf = (ctx) => path.join(ctx.config.contentDir, FILE);

export function readRegistry(ctx) {
  try { return JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')); } catch { return null; }
}
export function writeRegistry(ctx, reg) {
  const f = fileOf(ctx), tmp = f + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(reg, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, f); // атомарен запис
}
/** За хеша на съдържанието: кухните на рецептата са част от нея („чака публикуване“, когато са променени). */
export function assignmentsOf(ctx, slug) {
  const reg = readRegistry(ctx);
  return reg?.assignments?.[slug] ?? [];
}
