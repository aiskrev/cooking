// Файловете, с които телефонът приема връзките на сайта: истински шаблон минава, недописан или чужд – не. Пускане: node --test tests/mobile-links.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_ID, checkAasa, checkAssetLinks } from '../scripts/mobile/links-rules.mjs';

// Измислени стойности с правилна форма, само за теста.
const team = 'ABCDE12345', cert = Array.from({ length: 32 }, (_, i) => (i + 16).toString(16).toUpperCase()).join(':');
const [aasa, links] = [...readFileSync(new URL('../release/mobile/links/README.md', import.meta.url), 'utf8').matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
const fill = (s) => JSON.parse(s.replace(/<APPLE_TEAM_ID>/, team).replace(/<SHA-256[^>]*>/, cert));

test('шаблоните от release/mobile/links стават валидни след попълване', () => {
  assert.deepEqual(checkAasa(fill(aasa), team), []);
  assert.deepEqual(checkAssetLinks(fill(links), cert), []);
});
test('непопълнен шаблон, чуждо приложение и пробен ключ не минават', () => {
  assert.ok(checkAasa(JSON.parse(aasa)).length); assert.ok(checkAssetLinks(JSON.parse(links)).length);
  const other = fill(aasa); other.applinks.details[0].appIDs = [`${team}.com.aicommercestudio.mobile`];
  assert.match(checkAasa(other).join(), /чуждо/);
  assert.match(checkAasa(fill(aasa), 'ZZZZZ99999').join(), /Team ID/);
  const debug = fill(links); debug[0].target.sha256_cert_fingerprints = [cert.replace(/^.{23}/, 'FA:C6:17:45:DC:09:03:78')];
  assert.match(checkAssetLinks(debug).join(), /пробен ключ/);
  assert.match(checkAssetLinks([...fill(links), { relation: [], target: { package_name: 'x' } }]).join(), /чужд запис/);
  assert.deepEqual(checkAasa({}), ['липсва applinks.details']);
});
test('пътищата във файла са същите като в приложението', () => {
  const cfg = readFileSync(new URL('../apps/mobile/app.config.ts', import.meta.url), 'utf8');
  for (const p of ['/bg/recepti/', '/en/recipes/']) assert.ok(cfg.includes(`pathPrefix: '${p}'`), p);
  assert.ok(cfg.includes('`' + APP_ID + '${v.id}`'));
});
