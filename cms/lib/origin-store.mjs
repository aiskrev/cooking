// Файлът _origin.json до рецептите: какво от записите за проба и бележките за снимки стига до сайта. Източникът е базата (lib/origin.mjs);
// тук са само четенето, атомарният запис и частта за хеша на съдържанието (отделно, за да няма кръгово зареждане с recipes.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { ORIGIN_FILE, emptyOrigin, parseOrigin } from '../../src/lib/origin/index.ts';

const fileOf = (ctx) => path.join(ctx.config.contentDir, ORIGIN_FILE);
export function readOriginFile(ctx) {
  try { return parseOrigin(JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8'))); } catch { return emptyOrigin(); }
}
/** Записва само при разлика. Без нито един запис и без файл не създава нищо. */
export function writeOriginFile(ctx, data) {
  const f = fileOf(ctx), body = JSON.stringify(data, null, 2) + '\n';
  const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  if (old === body || (old === null && !Object.keys(data.trials).length && !Object.keys(data.photos).length)) return false;
  const tmp = `${f}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, body, 'utf8'); fs.renameSync(tmp, f);
  return true;
}
/** За хеша на съдържанието: нова проба или бележка за снимка също „чака публикуване“. Рецепта без записи няма тази част – хешът ѝ не се мени. */
export function originPart(ctx, slug) {
  const o = readOriginFile(ctx), t = o.trials[slug], p = o.photos[slug];
  return t || p ? JSON.stringify([t ?? null, p ?? null]) : '';
}
