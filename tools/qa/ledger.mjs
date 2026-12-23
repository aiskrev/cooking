// Дневник на истинските действия в браузъра: всяко натискане (isTrusted), всяка промяна на поле и всяка изменяща заявка към администрацията.
// От него coverage-report.mjs смята покритието: знаменателят е от обхода и от кода, числителят – само от записаното тук.
// Включва се сам през lib.mjs; изход: $OUT/ledger/<сценарий>-<роля>-<процес>.jsonl. Стойности на полета и тела на заявки НЕ се записват.
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.env.OUT || '/out', 'ledger');
const NAME = path.basename(process.argv[1] || 'scenario', '.mjs');
const ROLE = process.env.ROLE || 'owner';
let file = null;
const seen = new Set();
const write = (row) => {
  try {
    if (!file) { fs.mkdirSync(DIR, { recursive: true }); file = path.join(DIR, `${NAME}-${ROLE}-${process.pid}.jsonl`); }
    fs.appendFileSync(file, JSON.stringify({ script: NAME, role: ROLE, ...row }) + '\n');
  } catch { /* дневникът никога не проваля теста */ }
};

/** Описание на контрол – същото за обхода и за дневника, за да се сравняват. */
export const describeControl = `(el) => {
  const c = el.closest('button, input:not([type=hidden]), select, textarea, summary, a[href], [role=button], [draggable=true], label') || el;
  const t = c.tagName === 'LABEL' && c.control ? c.control : c;
  const lab = t.labels?.[0]?.innerText || '';
  const name = t.getAttribute('aria-label') || (['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName) ? lab || t.name || t.placeholder : t.innerText) || t.title || t.value || '';
  return { tag: t.tagName.toLowerCase(), type: t.getAttribute('type') || '', id: t.id || '', name: String(name).replace(/\\s+/g, ' ').trim().slice(0, 80),
    data: Object.keys(t.dataset).sort().join(','), href: t.getAttribute('href') || '', dialog: !!t.closest('dialog') };
}`;

export async function instrument(ctx) {
  await ctx.exposeBinding('__qaLedger', (_src, row) => write(row)).catch(() => {});
  await ctx.addInitScript(`(() => {
    const d = ${describeControl};
    const send = (kind) => (e) => { try { const pick = kind === 'change' && e.target.matches?.('select, input[type=file]'); // изборът през Playwright идва като непряко събитие
      if ((e.isTrusted || pick) && location.pathname.startsWith('/admin') && e.target instanceof Element) window.__qaLedger({ kind, page: location.pathname, ...d(e.target) }); } catch { /* */ } };
    addEventListener('click', send('click'), true);
    addEventListener('change', send('change'), true);
    addEventListener('drop', send('drop'), true);
  })()`);
  ctx.on('response', (r) => {
    const q = r.request(), p = new URL(r.url()).pathname;
    if (q.method() === 'GET' || q.method() === 'HEAD') { // четене: по веднъж за вид адрес и код
      const kind = /^\/admin\/(api|media|assets)\//.test(p) && r.status() !== 304 ? `${r.status()} ${p.split('/').length} ${p.split('/').filter((x) => /^[a-z-]+$/.test(x) && !x.startsWith('qa-')).join('/')}` : '';
      if (!kind || seen.has(kind)) return; seen.add(kind);
    }
    if (p.startsWith('/admin')) write({ kind: 'request', method: q.method(), path: p, status: r.status() });
  });
  return ctx;
}
