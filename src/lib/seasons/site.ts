// Сезонният календар при сглобяването: периодите с ръчната корекция, колекциите от публикуваните рецепти и разписанието.
import fs from 'node:fs';
import path from 'node:path';
import data from './periods.json' with { type: 'json' };
import { applyOverrides, collect, OVERRIDES_FILE, periodOn, parseIso, readOverrides, schedule, sofiaToday, type ActivePeriod, type Period } from './core';
import { getCoverPhoto, getRecipes, type Recipe } from '../recipes';
import { BUILD_NOW } from '../hero-manifest';
import type { Locale } from '../../i18n';

export const SOURCES = data.sources as Record<string, { url: string; checked: string }>;

const overrides = () => {
  let json: unknown = null;
  try { json = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/content/recipes', OVERRIDES_FILE), 'utf8')); } catch { /* няма корекции */ }
  return readOverrides(json, data.periods.map((p) => p.id));
};

export interface Season { period: ActivePeriod; recipes: Recipe[]; fallback: boolean; datesChanged: boolean }

export async function getSeasons(locale: Locale) {
  const fix = overrides(), recipes = await getRecipes(locale), byId = new Map(recipes.map((r) => [r.id, r]));
  // Карта без снимка би счупила спокойния раздел: участват само рецептите със снимка
  const usable = (await Promise.all(recipes.map(async (r) => ((await getCoverPhoto(r)) ? { slug: r.id, tags: r.bg.tags } : null)))).filter((x) => x !== null);
  const periods = applyOverrides(data.periods as Period[], fix);
  const seasons: Season[] = periods.filter((p) => !p.off).map((period) => {
    const c = collect(period, usable, fix[period.id]);
    return { period, recipes: c.slugs.map((s) => byId.get(s)!), fallback: c.fallback, datesChanged: !!(fix[period.id]?.start && fix[period.id]?.end) };
  });
  const today = sofiaToday(BUILD_NOW), year = Number(today.slice(0, 4));
  return { seasons, year, today, current: periodOn(periods, parseIso(today)!)?.id ?? '', schedule: schedule(periods, year - 1, year + 8) };
}
