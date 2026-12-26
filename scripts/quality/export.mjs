// Износ на проблемите: JSON и CSV. Текстът идва от редактори и от сглобения сайт, затова се смята за чужд:
// CSV клетка, която електронна таблица би изчислила като формула, получава апостроф отпред; знаците за нов ред остават в кавички.
export const COLUMNS = ['key', 'severity', 'certainty', 'module', 'lang', 'slug', 'url', 'cause', 'evidence', 'expected', 'actual', 'edit', 'first_seen', 'last_seen', 'state'];
const FORMULA = /^[\s\u0000-\u001f\u00a0\u200b\ufeff]*[=+\-@\uff1d\uff0b\uff0d\uff20]|^[\t\r]/;
export const csvCell = (v) => { let s = v === null || v === undefined ? '' : String(v); if (FORMULA.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
export const toCsv = (rows, columns = COLUMNS) => '\ufeff' + [columns.map(csvCell).join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
/** „<“ става \u003c: файлът остава безопасен и ако някой го вгради в страница */
export const toJson = (value) => JSON.stringify(value, null, 1).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
