// Мобилен каталог: публични ID, версии, manifest, стъпки, кадри и общите правила. Сравнението е на scripts/mobile/check-export.mjs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { runScript } from '../run-script.mjs';

const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const CODES = [[/^отпечатък или размер/, 'checksum'], [/бройка$/, 'count'], [/непозволено поле/, 'private-field'], [/снимк|ред на снимка/, 'photos'], [/стъпк/, 'steps'], [/продукт/, 'products'], [/основни данни/, 'basics'], [/^липсва в dist/, 'image-missing']];

export const checks = [
  {
    id: 'mobile-manifest', module: 'mobile', title: 'Версия и manifest на мобилния каталог', scope: 'global', needs: ['dist'],
    run(ctx, emit) {
      const dir = path.join(ctx.distDir, 'mobile/v1'), url = '/mobile/v1/manifest.json', m = read(path.join(dir, 'manifest.json')), bad = (code, x) => emit({ code, severity: 'error', certainty: 'proven', url, ...x });
      if (!m) { bad('manifest', { cause: 'Мобилният каталог липсва или не се чете', evidence: 'mobile/v1/manifest.json', expected: 'валиден JSON с версия и двата езика', actual: 'няма или е повреден' }); return { checked: 0 }; }
      const contract = path.join(ctx.appDir, 'apps/mobile/src/core/contract.ts'), known = fs.existsSync(contract) ? Number(/SCHEMA\s*=\s*(\d+)/.exec(fs.readFileSync(contract, 'utf8'))?.[1]) : null;
      if (!(m.schemaVersion >= 1) || m.minSchemaVersion > m.schemaVersion) bad('schema-version', { cause: 'Невалидна версия на схемата', evidence: `schemaVersion ${m.schemaVersion}, minSchemaVersion ${m.minSchemaVersion}`, expected: 'minSchemaVersion ≤ schemaVersion', actual: `${m.minSchemaVersion} / ${m.schemaVersion}` });
      if (known && m.minSchemaVersion > known) bad('schema-unsupported', { cause: 'Приложението не разбира тази версия на каталога', evidence: `каталогът иска поне ${m.minSchemaVersion}, приложението знае ${known}`, expected: `до ${known}`, actual: String(m.minSchemaVersion) });
      let n = 0;
      for (const l of ['bg', 'en']) {
        const ref = m.locales?.[l]?.index, f = ref && path.join(dir, ref.url.replace('/mobile/v1/', '')), body = f && fs.existsSync(f) ? fs.readFileSync(f) : null;
        if (!body) { bad('index-missing', { lang: l, cause: 'Списъкът с рецепти за приложението липсва', evidence: ref?.url ?? 'няма адрес в manifest', expected: 'съществуващ файл', actual: 'няма' }); continue; }
        if (createHash('sha256').update(body).digest('hex') !== ref.sha256 || body.length !== ref.bytes) { bad('checksum', { lang: l, locus: ref.url, cause: 'Отпечатъкът в manifest не отговаря на файла', evidence: ref.url, expected: `${ref.bytes} байта, ${ref.sha256?.slice(0, 12)}…`, actual: `${body.length} байта` }); continue; }
        const index = JSON.parse(body); n += index.recipes.length;
        if (index.recipes.length !== m.locales[l].count) bad('count', { lang: l, locus: l, cause: 'Броят в manifest не отговаря на списъка', evidence: `manifest: ${m.locales[l].count}`, expected: String(m.locales[l].count), actual: String(index.recipes.length) });
        // офлайн пакетът на рецепта = нейният JSON и кадрите в него
        for (const r of index.recipes) { const p = path.join(dir, r.detail.url.replace('/mobile/v1/', '')); if (!fs.existsSync(p) || fs.statSync(p).size !== r.detail.bytes) bad('offline-package', { lang: l, slug: r.id, cause: 'Данните за офлайн пакета липсват или са с друг размер', evidence: r.detail.url, expected: `${r.detail.bytes} байта`, actual: fs.existsSync(p) ? `${fs.statSync(p).size} байта` : 'няма файл' }); }
        ctx.metrics.mobile = { ...ctx.metrics.mobile, releaseId: m.releaseId, [`${l}Index`]: ref.bytes };
      }
      return { checked: n };
    },
  },
  {
    id: 'mobile-content', module: 'mobile', title: 'Мобилен каталог срещу рецептите', scope: 'global', needs: ['content', 'dist'],
    async run(ctx, emit) {
      if (!read(path.join(ctx.distDir, 'mobile/v1/manifest.json'))) return { skipped: 'няма мобилен каталог (отчетено при manifest)' };
      const { data } = await runScript(ctx, 'scripts/mobile/check-export.mjs', [path.join(ctx.distDir, 'mobile/v1'), ctx.contentDir, '--dist', ctx.distDir]);
      for (const msg of data.errors) {
        const m = /^(?:(bg|en)\/)?([a-z0-9-]+): (.*)$/.exec(msg), known = m && ctx.items().some((i) => i.slug === m[2]);
        emit({ code: CODES.find(([re]) => re.test(msg))?.[1] ?? 'other', severity: 'error', certainty: 'proven', lang: m?.[1] ?? '', slug: known ? m[2] : '', locus: msg.replace(/\d+ вместо \d+/, '').slice(0, 120), cause: `Приложението и рецептата се различават: ${known ? m[3] : msg}`, evidence: `scripts/mobile/check-export.mjs: ${msg}`, expected: 'същите ID, стъпки, кадри, продукти и времена', actual: msg });
      }
      return { checked: data.checked, note: 'сравнява се с последната сглобена версия; непубликувана редакция също се отчита' };
    },
  },
  {
    id: 'mobile-shared', module: 'mobile', title: 'Общи правила на сайта и приложението', scope: 'global', needs: [],
    async run(ctx, emit) {
      const script = path.join(ctx.appDir, 'apps/mobile/scripts/sync-shared.mjs');
      if (!fs.existsSync(script)) return { skipped: 'кодът на приложението го няма тук; проверява се от командния ред и в CI' };
      const out = await new Promise((resolve, reject) => { const c = spawn(process.execPath, [script, '--check'], { cwd: path.dirname(path.dirname(script)), stdio: ['ignore', 'pipe', 'pipe'], signal: ctx.signal }); let s = ''; c.stdout.on('data', (b) => (s += b)); c.stderr.on('data', (b) => (s += b)); c.on('error', reject); c.on('close', (code) => resolve({ code, s })); });
      const lines = out.s.split('\n').filter((l) => l.startsWith('Разминаване'));
      if (out.code && !lines.length) throw new Error(`sync-shared.mjs: ${out.s.slice(-200)}`);
      for (const l of lines) emit({ code: 'shared-rules', severity: 'error', certainty: 'proven', locus: /src\/shared\/[\w.-]+/.exec(l)?.[0] ?? l, cause: 'Общо правило е различно в сайта и в приложението', evidence: l.slice(0, 300), expected: 'еднакъв файл (npm run sync-shared в apps/mobile)', actual: 'разминаване' });
      return { checked: 1 };
    },
  },
];
