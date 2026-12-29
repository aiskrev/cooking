// Записите за проба и бележките за снимки, които администрацията оставя до рецептите. Чете се само при сглобяване.
// Липсващ или повреден файл = няма записи (страницата казва „още няма записана проба“), не грешка.
import fs from 'node:fs';
import path from 'node:path';
import { ORIGIN_FILE, emptyOrigin, parseOrigin, type OriginData } from './index';

let cache: OriginData | undefined;
export function readOrigin(): OriginData {
  if (cache && import.meta.env.PROD) return cache;
  try { cache = parseOrigin(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/content/recipes', ORIGIN_FILE), 'utf8'))); } catch { cache = emptyOrigin(); }
  return cache;
}
