// Записите на английския превод са в същата история като рецептата: „Върни“ не бива да ги сложи на мястото на българския текст.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {} } });
const A = await import('../lib/auth.mjs');
const { readRecipe, recordRevision, listRevisions } = await import('../lib/recipes.mjs');
const { createApp } = await import('../app.mjs');
test.after(cleanup);
const app = createApp(ctx), PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const owner = adminClient(app, { ip: '198.51.100.1' }); await owner.login('owner@example.invalid', PW);

test('ревизия на превода не може да замени българската рецепта', async () => {
  const r = readRecipe(ctx, 'edna-supa'), title = r.data.title;
  const bg = recordRevision(ctx, 'edna-supa', 'save', r.data, r.body, null);
  const en = recordRevision(ctx, 'edna-supa', 'translation', { ...r.data, title: 'A plain English soup' }, 'English body', null);
  const no = await owner.req('POST', `/admin/api/recipes/edna-supa/revisions/${en}/restore`, {});
  assert.equal(no.status, 422); assert.match(no.data.error, /превод/);
  assert.equal(readRecipe(ctx, 'edna-supa').data.title, title);
  assert.equal((await owner.req('POST', `/admin/api/recipes/edna-supa/revisions/${bg}/restore`, {})).status, 200);
  assert.ok(listRevisions(ctx, 'edna-supa').some((x) => x.action === 'translation')); // остава видима в историята
});
