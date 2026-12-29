// Входна точка: администрация (/admin) и API (/api) на блога „Модерна кухня с Мишлен щрих“.
// Публичният сайт остава статичен и се сервира от Caddy; тази услуга е достъпна само през него.
// Маршрутите се сглобяват в app.mjs (същото приложение се ползва и от тестовете).
import { serve } from '@hono/node-server';
import { createContext } from './lib/ctx.mjs';
import { purgeExpired } from './lib/auth.mjs';
import { purgeMembers } from './lib/members.mjs';
import { mailEnabled } from './lib/mailer.mjs';
import { registerExistingReleases } from './lib/publish.mjs';
import { runDue } from './lib/workflow.mjs';
import { recoverRestore } from './lib/backup.mjs';
import { createApp } from './app.mjs';

const ctx = createContext();
registerExistingReleases(ctx);
const restored = recoverRestore(ctx);
if (restored) console.log(`[cms] прекъснато възстановяване на рецептите: ${restored === 'finished' ? 'довършено' : 'върнато към предишното състояние'}`);
const purge = () => { purgeExpired(ctx); purgeMembers(ctx); };
purge();
setInterval(purge, 10 * 60e3).unref();
// насрочени публикувания: проверка всяка минута (рецептата става „публикувана“; сайтът се сглобява отделно)
const due = () => { try { const r = runDue(ctx); if (r.published.length || r.returned.length) console.log(`[cms] насрочени: публикувани ${r.published.join(', ') || '—'}; върнати за преглед ${r.returned.map((x) => x.slug).join(', ') || '—'}`); } catch (e) { console.error('[cms] грешка при насрочените публикувания:', e.message); } };
due();
setInterval(due, 60e3).unref();
console.log(`[cms] база: ${ctx.paths.db}; приложени миграции: ${ctx.applied.join(', ') || 'няма нови'}; писма: ${ctx.config.mail.transport}${mailEnabled(ctx) ? '' : ' (изключени – регистрацията не е налична)'}`);

if (ctx.config.assist.asked && !ctx.config.assist.enabled) console.warn(`[assist] изключен – липсва или е невалидно: ${ctx.config.assist.missing.join(', ')}`);
else if (ctx.config.assist.enabled) console.log(`[assist] включен: ${ctx.config.assist.model}, таван ${ctx.config.assist.monthly / 1e6} USD на месец и ${ctx.config.assist.daily / 1e6} USD на ден`);

const app = createApp(ctx);
const server = serve({ fetch: app.fetch, port: ctx.config.port, hostname: '0.0.0.0' }, (i) => console.log(`[cms] слуша на порт ${i.port}`));
const stop = () => { server.close(); ctx.db.close(); process.exit(0); };
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
