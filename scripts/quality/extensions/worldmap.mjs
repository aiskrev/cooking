// „Кулинарна карта на света“ (F11): видима кухня с рецепти без място на картата и запис без държава в геометрията. Само четене.
import fs from 'node:fs';
import path from 'node:path';
import { placeOf } from '../../../src/lib/worldmap/core.ts';

const read = (ctx, p) => { const f = path.join(ctx.appDir, p); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const used = (ctx) => {
  const reg = ctx.json('_cuisines.json'), live = new Set(ctx.published().map((i) => i.slug));
  const ids = new Set(Object.entries(reg?.assignments ?? {}).filter(([slug]) => live.has(slug)).flatMap(([, list]) => list));
  return (reg?.cuisines ?? []).filter((c) => c.status === 'active' && c.visible && ids.has(c.id));
};

export const checks = [{
  id: 'features-worldmap', module: 'features', title: 'Карта на света: държави и кухни', scope: 'global',
  run(ctx, emit) {
    const places = read(ctx, 'src/lib/worldmap/places.json');
    if (!places) return { skipped: 'таблицата кухня → държава я няма' };
    const geo = read(ctx, 'public/geo/world.json'), codes = new Set((geo?.countries ?? []).map((c) => c.c));
    const issue = (code, severity, locus, cause, expected, actual) => emit({ code, severity, certainty: 'proven', locus, edit: '/admin/cuisines', cause, evidence: `${locus}: ${actual}`, expected, actual });
    const list = used(ctx);
    for (const c of list) {
      const p = placeOf(places, c.id);
      if (p.kind === 'unplaced') issue('worldmap-unplaced', 'info', c.id, `Кухнята „${c.bg}“ стои само в списъка на картата`, 'запис в src/lib/worldmap/places.json, ако държавата е сигурна', 'без държава и регион');
      for (const code of geo ? p.countries : []) if (!codes.has(code)) issue('worldmap-no-geometry', 'error', `${c.id}/${code}`, 'Държавата липсва в очертанията на картата', 'код от public/geo/world.json', code);
    }
    return { checked: list.length };
  },
}];

