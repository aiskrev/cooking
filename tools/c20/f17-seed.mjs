// Двама измислени потребители с потвърден имейл. Пуска се само от tools/c20/f17-account.sh във временен контейнер.
import { createContext } from '/app/cms/lib/ctx.mjs';
import { hashPassword } from '/app/cms/lib/auth.mjs';

const ctx = createContext(), hash = await hashPassword(process.env.E2E_PW), at = Date.now();
for (const [email, name] of [['purvi@example.invalid', 'Пробен Първи'], ['vtori@example.invalid', 'Пробен Втори']])
  ctx.db.run('INSERT INTO users (email, email_verified_at, display_name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', email, at, name, hash, at, at);
ctx.db.close();
