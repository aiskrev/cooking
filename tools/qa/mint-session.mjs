// Служебно (само за изолирана тестова среда): създава администраторска сесия и печата бисквитката, за да се провери интерфейсът в браузър без въвеждане на парола.
import { createContext } from '../../cms/lib/ctx.mjs';
import { createSession } from '../../cms/lib/auth.mjs';
const ctx = createContext();
const u = ctx.db.get('SELECT * FROM admin_users ORDER BY id LIMIT 1');
console.log(createSession(ctx, u, { ip: '127.0.0.1', ua: 'qa-browser' }));
ctx.db.close();
