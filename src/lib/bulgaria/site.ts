// Решенията на редактора за сайта: src/content/recipes/_regions.json (пише го администрацията). Няма файл = няма потвърдени връзки.
import fs from 'node:fs';
import path from 'node:path';
import data from './regions.json';
import { DECISIONS_FILE, parseDecisions, type Decisions } from './core';

export const REGIONS = data.regions;
export type SiteRegion = (typeof REGIONS)[number];
export const SOURCES = data.sources as Record<string, { url: string; checked: string; bg: string; en: string }>;
export function readDecisions(): Decisions {
  try { return parseDecisions(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/content/recipes', DECISIONS_FILE), 'utf8')), REGIONS.map((r) => r.id)); } catch { return {}; }
}
