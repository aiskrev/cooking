// F10: микрофонът е позволен само на публичните страници. Администрацията, API и страницата за грешка остават без него,
// а останалите ограничения не се разхлабват никъде.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { securityHeaders } from '../cms/lib/http.mjs';

const OFF = 'camera=(), microphone=(), geolocation=(), interest-cohort=()';
const PUBLIC = 'camera=(), microphone=(self), geolocation=(), interest-cohort=()';
const read = (f) => readFileSync(new URL(`../deploy/${f}`, import.meta.url), 'utf8').replace(/\r/g, '');
const policies = (text) => [...text.matchAll(/^\s*(?:header (@\w+) )?Permissions-Policy "([^"]*)"/gm)].map((m) => [m[1] ?? '', m[2]]);

test('с администрация: /admin и /api без микрофон, останалото – само за самия сайт', () => {
  for (const f of ['Caddyfile.prod', 'Caddyfile.cms']) {
    const text = read(f);
    assert.match(text, /^\s*@private path \/admin \/admin\/\* \/api\/\*$/m, f);
    assert.match(text, /^\s*@public not path \/admin \/admin\/\* \/api\/\*$/m, f);
    assert.deepEqual(policies(text), [['@private', OFF], ['@public', PUBLIC], ['', OFF]], f);
  }
});
test('само статичен сайт: микрофонът е за самия сайт, страницата за грешка е без него', () => {
  for (const f of ['Caddyfile.container', 'Caddyfile.snippet']) assert.deepEqual(policies(read(f)), [['', PUBLIC], ['', OFF]], f);
});
test('Node услугата (администрация и API) не разрешава микрофон', () => {
  for (const admin of [true, false]) {
    const got = {};
    securityHeaders({ header: (k, v) => { got[k] = v; } }, { admin });
    assert.equal(got['Permissions-Policy'], 'camera=(), microphone=(), geolocation=()');
  }
});
