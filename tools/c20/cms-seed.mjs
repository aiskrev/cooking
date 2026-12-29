// Изолирана администрация за сценариите: временни данни, измислени потребители и една умишлено счупена рецепта. Пуска се само от tools/c20/cms-e2e.sh.
import fs from 'node:fs';
import path from 'node:path';
import { createContext } from '/app/cms/lib/ctx.mjs';
import { createOwner } from '/app/cms/lib/auth.mjs';
import { createAdmin } from '/app/cms/lib/admins.mjs';

const { CONTENT_DIR, RELEASES_DIR, E2E_PW } = process.env, ctx = createContext();
await createOwner(ctx, { email: 'owner@example.invalid', name: 'Пробен собственик', password: E2E_PW });
await createAdmin(ctx, { email: 'viewer@example.invalid', name: 'Пробен наблюдател', role: 'viewer', password: E2E_PW });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
fs.symlinkSync('r-20260101000000', path.join(RELEASES_DIR, 'current'));
const dir = path.join(CONTENT_DIR, 'proba-loshi-edinitsi'); fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir, 'index.md'), `---\ntitle: "=Проба <img src=x onerror=alert(1)>"\ndescription: Измислена рецепта само за проверката.\ncategory: Супи\nmethod: [Варене]\ndate: 2026-01-01\nstatus: reconstruction\nreview: true\nservings: 2\nprepTime: 5\ncookTime: 10\ningredients:\n  - items:\n      - { amount: 3, unit: "=ведра", name: "леща <b>проба</b>" }\nsteps:\n  - text: Сварете лещата.\n---\n`);
ctx.db.close();
