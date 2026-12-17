// JSON в <script>: текст от рецепта не може да затвори елемента (AUD-SEC-03). node --test tests/json-in-script.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { jsonForScript } from '../src/lib/text.ts';

const root = path.resolve(import.meta.dirname, '../src');

test('„</script>“ и „<!--“ в заглавие, описание и стъпка не излизат от елемента, а стойността е същата', () => {
  const recipe = { title: '</script><meta http-equiv=refresh content="0;url=/x">', description: '<!-- <script>', steps: [{ cue: "a </SCRIPT > b < c & \u2028" }] };
  const out = jsonForScript(recipe);
  assert.ok(!out.includes('<'), out);
  assert.deepEqual(JSON.parse(out), recipe);
});

test('нито един шаблон не вгражда JSON.stringify направо със set:html', () => {
  const files = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.astro'));
  assert.ok(files.length > 20);
  const bad = files.filter((f) => /set:html=\{\s*JSON\.stringify/.test(fs.readFileSync(path.join(root, f), 'utf8')));
  assert.deepEqual(bad, []);
});
