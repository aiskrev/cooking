// Правила за двата файла, с които телефонът приема връзките на сайта. Без сертификати и идентификатори в кода: те се подават отвън.
// Проверка на готов файл преди качване: node scripts/mobile/links-rules.mjs <apple-app-site-association> <assetlinks.json> [Team ID] [SHA-256]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const APP_ID = 'com.aicommercestudio.recipes';
export const PATHS = ['/bg/recepti/*', '/en/recipes/*'];

export function checkAasa(j, team) {
  const e = [], d = j?.applinks?.details;
  if (!Array.isArray(d) || !d.length) return ['липсва applinks.details'];
  const ids = d.flatMap((x) => x.appIDs ?? (x.appID ? [x.appID] : []));
  if (!ids.length) e.push('няма appIDs');
  for (const id of ids) {
    if (!/^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/.test(id)) e.push(`appID „${id}“ не е <Team ID>.<bundle ID>`);
    else if (!id.endsWith(`.${APP_ID}`)) e.push(`чуждо приложение „${id}“`);
    else if (team && id !== `${team}.${APP_ID}`) e.push(`друг Team ID в „${id}“`);
  }
  const paths = d.flatMap((x) => (x.components ?? []).filter((c) => !c.exclude).map((c) => c['/']).concat(x.paths ?? []));
  for (const p of PATHS) if (!paths.includes(p)) e.push(`липсва път ${p}`);
  for (const p of paths) if (!PATHS.includes(p)) e.push(`излишен път ${p}`);
  return e;
}
export function checkAssetLinks(j, cert) {
  if (!Array.isArray(j) || !j.length) return ['не е списък'];
  const e = [], own = j.filter((x) => x?.target?.namespace === 'android_app' && x.target.package_name === APP_ID);
  if (!own.length) e.push(`няма запис за ${APP_ID}`);
  for (const x of j) if (!own.includes(x)) e.push(`чужд запис ${x?.target?.package_name ?? '?'}`);
  for (const x of own) {
    if (!x.relation?.includes('delegate_permission/common.handle_all_urls')) e.push('липсва handle_all_urls');
    const c = x.target.sha256_cert_fingerprints ?? [];
    if (!c.length) e.push('няма отпечатък');
    for (const f of c) {
      if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f)) e.push(`отпечатъкът „${String(f).slice(0, 24)}“ не е SHA-256`);
      // Пробният ключ на Android е публичен: с него всяко чуждо приложение би се представило за нашето.
      if (/^FA:C6:17:45:DC:09:03:78/.test(f)) e.push('това е публичният пробен ключ на Android');
    }
    if (cert && !c.includes(cert)) e.push('липсва отпечатъкът от Play App Signing');
  }
  return e;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [aasa, links, team, cert] = process.argv.slice(2), read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const e = [...checkAasa(read(aasa), team).map((x) => `Apple: ${x}`), ...checkAssetLinks(read(links), cert).map((x) => `Android: ${x}`)];
  console.log(e.length ? e.join('\n') : 'Двата файла са наред.'); process.exit(e.length ? 1 : 0);
}
