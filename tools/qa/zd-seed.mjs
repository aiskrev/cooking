// Допълнение към v6-seed за ИЗОЛИРАНАТА среда: по един администратор за всяка роля, коментари и оценки, за да има какво да се управлява.
// Пуска се след v6-seed: node tools/qa/zd-seed.mjs <файл-за-парола>
import fs from 'node:fs';
import { createContext } from '../../cms/lib/ctx.mjs';
import { createAdmin } from '../../cms/lib/admins.mjs';
import { addComment, adminReply, moderate, reportComment, setRating } from '../../cms/lib/community.mjs';

const ctx = createContext();
const password = fs.readFileSync(process.argv[2], 'utf8').trim();
const users = [['admin', 'admin', false], ['editor', 'editor', false], ['editorpub', 'editor', true], ['translator', 'translator', false], ['moderator', 'moderator', false], ['viewer', 'viewer', false], ['target', 'viewer', false]];
for (const [name, role, canPublish] of users) {
  const email = `qa-${name}@example.invalid`;
  if (ctx.db.get('SELECT 1 AS x FROM admin_users WHERE email = ?', email)) continue;
  const r = await createAdmin(ctx, { email, name: `QA ${name}`, password, role, canPublish });
  if (!r.ok) throw new Error(`${email}: ${r.error}`);
}
ctx.db.run('UPDATE admin_users SET must_change_password = 0');

const say = (slug, n, parentId = null) => {
  const r = addComment(ctx, { slug, name: `Посетител ${n}`, body: `Синтетичен коментар номер ${n} за проверка на модерацията.`, parentId, actorId: `qa-actor-${n}`, ip: `10.0.0.${n}` });
  if (!r.ok) throw new Error(r.error);
  return r.id;
};
if (!ctx.db.get('SELECT 1 AS x FROM comments LIMIT 1')) {
  const first = say('qa-recipe-a', 1);
  say('qa-recipe-a', 2);
  say('qa-recipe-b', 3);
  const approved = say('qa-recipe-b', 4);
  moderate(ctx, { id: approved, action: 'approve', adminId: 1 });
  moderate(ctx, { id: first, action: 'approve', adminId: 1 });
  adminReply(ctx, { parentId: first, body: 'Отговор от екипа за проверка.', adminId: 1, adminName: 'QA' });
  reportComment(ctx, { id: approved, actorId: 'qa-actor-9', ip: '10.0.0.9', reason: 'spam' });
  for (const [n, score] of [[1, 5], [2, 4], [3, 2]]) setRating(ctx, { slug: 'qa-recipe-a', actorId: `qa-actor-${n}`, ip: `10.0.0.${n}`, score });
}
console.log('Роли:', ctx.db.all('SELECT email, role, can_publish FROM admin_users').map((u) => `${u.email.split('@')[0]}=${u.role}${u.can_publish ? '+pub' : ''}`).join(', '));
console.log('Коментари:', ctx.db.get('SELECT COUNT(*) AS n FROM comments').n, 'оценки:', ctx.db.get('SELECT COUNT(*) AS n FROM ratings').n);
// дълъг списък за прелистването: само при QA_LONG_LIST=1 (другите сценарии броят коментарите на страницата)
if (process.env.QA_LONG_LIST && !ctx.db.get("SELECT 1 AS x FROM comments WHERE recipe_slug = 'qa-big' LIMIT 1")) for (let i = 1; i <= 25; i++) ctx.db.run("INSERT INTO comments (recipe_slug, author_name, body, status, body_hash, created_at, updated_at) VALUES ('qa-big', ?, ?, 'rejected', ?, ?, ?)", `Гост ${i}`, `Синтетичен дълъг списък ${i}`, `qa-long-${i}`, Date.now() - i * 1000, Date.now() - i * 1000);
