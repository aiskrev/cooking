// F19: /api/account/sync/v1/* – частният протокол за синхронизация (docs/roadmap/cooking-20/SYNC_BG.md).
// Браузърът влиза със сесията си (и CSRF токен при промяна), приложението – с код на устройство в заглавката Authorization.
// Кодът на устройство се приема само тук. Нищо от тези адреси не влиза в публичния /mobile/v1, в картата на сайта или в кеш.
import { bodyLimit } from 'hono/body-limit';
import { clientIp, originOk } from '../lib/http.mjs';
import { login } from '../lib/members.mjs';
import { allow } from '../lib/community.mjs';
import { readPhoto, savePhoto } from '../lib/diary.mjs';
import { addDevice, deviceByToken, listDevices, removeDevice } from '../lib/devices.mjs';
import { applyOps, changes, photoGone, status } from '../lib/sync.mjs';

const V = '/api/account/sync/v1';
export const RATE = { read: 1200, write: 600, photo: 300, windowMs: 3600e3 };

export function registerSync(app, ctx, { guard }) {
  const { member, writeJson, readJson } = guard;
  const tooBig = (c) => c.json({ error: 'Заявката е твърде голяма.', code: 'too_big' }, 413);
  const small = bodyLimit({ maxSize: 16 * 1024, onError: tooBig }), batch = bodyLimit({ maxSize: 1024 * 1024, onError: tooBig }), photo = bodyLimit({ maxSize: 4.5 * 1024 * 1024, onError: tooBig });
  const done = (c, r) => { if (r.ok) return c.json(r); const { status: code = 400, ...body } = r; return c.json(body, code); };
  const limited = (c, what, userId) => {
    if (allow(ctx, `sync-${what}:${userId}`, RATE[what], RATE.windowMs)) return null;
    c.header('Retry-After', '60');
    return c.json({ error: 'Твърде много заявки.', code: 'rate' }, 429);
  };

  /** Собственикът: по код на устройство или по сесия. С Authorization бисквитките не се гледат. */
  const byToken = (c) => {
    const s = deviceByToken(ctx, /^Bearer (\S{1,100})$/.exec(c.req.header('authorization'))?.[1]);
    if (!s) return c.json({ error: 'Необходим е вход.', code: 'auth' }, 401);
    return originOk(ctx, c) ? s : c.json({ error: 'Заявката е от друг произход.' }, 403);
  };
  const who = (c) => (c.req.header('authorization') !== undefined ? byToken(c) : member(c));
  /** [отговор за грешка] или [null, собственик, тяло]; owner в тялото пази от раздел, останал отворен от предишния профил */
  const write = async (c, { owner = true } = {}) => {
    let s, b;
    if (c.req.header('authorization') !== undefined) {
      s = byToken(c); if (s instanceof Response) return [s];
      b = c.req.method === 'DELETE' && !c.req.header('content-type') ? {} : await readJson(c); if (b instanceof Response) return [b];
    } else { const [e, session, body] = await writeJson(c); if (e) return [e]; [s, b] = [session, body]; }
    return owner && b.owner !== s.id ? [c.json({ error: 'Профилът е сменен. Презаредете страницата.', code: 'owner' }, 409)] : [null, s, b];
  };

  app.get(V, async (c) => {
    const s = await who(c); if (s instanceof Response) return s;
    return limited(c, 'read', s.id) ?? c.json(status(ctx, s.id));
  });
  app.get(`${V}/changes`, async (c) => {
    const s = await who(c); if (s instanceof Response) return s;
    return limited(c, 'read', s.id) ?? done(c, changes(ctx, s.id, { cursor: c.req.query('cursor'), kinds: c.req.query('kinds'), limit: c.req.query('limit') }));
  });
  app.post(`${V}/ops`, batch, async (c) => {
    const [e, s, b] = await write(c); if (e) return e;
    return limited(c, 'write', s.id) ?? done(c, applyOps(ctx, s.id, b.ops, s.device?.name ?? ''));
  });

  // ---------- снимки: отделно от останалото, само когато човекът ги е избрал ----------
  app.put(`${V}/photos/:id`, photo, async (c) => {
    const [e, s, b] = await write(c); if (e) return e;
    const id = c.req.param('id');
    if (photoGone(ctx, s.id, id)) return c.json({ ok: true, status: 'deleted' }); // изтрита от друго устройство: не се качва пак
    const over = limited(c, 'photo', s.id); if (over) return over;
    const r = await savePhoto(ctx, s.id, String(b.entry ?? ''), id, { owner: s.id, data: b.data });
    return r.ok ? c.json({ ok: true, status: 'ok' }) : done(c, r);
  });
  app.get(`${V}/photos/:id`, async (c) => {
    const s = await who(c); if (s instanceof Response) return s;
    const data = readPhoto(ctx, s.id, c.req.param('id'));
    return data ? c.body(data, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store' }) : c.json({ error: 'Записът не е намерен.' }, 404);
  });

  // ---------- устройства ----------
  app.post(`${V}/devices`, small, async (c) => {
    const b = await readJson(c); if (b instanceof Response) return b;
    const ip = clientIp(c), r = await login(ctx, { email: b.email, password: b.password, ip }); // същите ограничения за грешни опити като при входа в сайта
    if (!r.ok) return c.json({ error: r.error, code: r.status === 429 ? 'rate' : r.status === 403 ? 'suspended' : 'login' }, r.status);
    const d = addDevice(ctx, r.user, { name: b.name, platform: b.platform, ip });
    return d.ok ? c.json({ ...d, user: { id: r.user.id, displayName: r.user.display_name } }, 201) : done(c, d);
  });
  app.get(`${V}/devices`, async (c) => {
    const s = await who(c); if (s instanceof Response) return s;
    return c.json({ devices: listDevices(ctx, s.id, s.device?.id) });
  });
  app.delete(`${V}/devices/:id`, async (c) => {
    const [e, s] = await write(c, { owner: false }); if (e) return e;
    const id = c.req.param('id');
    // приложението може да отпише само себе си; останалите се премахват от профила в сайта
    if (s.device && id !== 'current' && id !== s.device.id) return c.json({ error: 'Устройството не е намерено.' }, 404);
    const r = removeDevice(ctx, s.id, s.device ? s.device.id : id, clientIp(c));
    return r.ok ? c.json({ ok: true, message: 'Устройството е премахнато.' }) : done(c, r);
  });
}
