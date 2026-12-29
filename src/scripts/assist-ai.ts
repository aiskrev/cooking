// Въпрос към външния помощник (F07) под отговора по правила. Само при ENABLE_ASSIST=1; тръгва единствено при натискане на бутона.
// Праща адрес, език, версия, стъпка, порции, номера на замени и въпроса. Отговорът се показва само като текст; връзки има само към стъпките.
import { locale } from '../i18n/client';
import { tAssistAi } from '../i18n/features/assist-ai';
import type { Shown } from './assist';
import { el } from './el';
import { recipeId } from './recipe-state';

interface Row { text: string; href?: string }
interface Reply { found: boolean; facts: Row[]; calc: Row[]; suggestions: Row[] }
type Key = Parameters<typeof tAssistAi>[1];
const x = (k: Key) => tAssistAi(locale, k), running = new Map<HTMLElement, AbortController>();
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((r): r is Row => typeof r?.text === 'string') : []);
const list = (title: Key, v: Row[]) => v.length > 0 && el('div', {}, el('h4', { textContent: x(title) }), el('ul', {}, ...v.map((r) => el('li', { textContent: `${r.text} ` }, /^#stapka-\d+$/.test(r.href ?? '') && document.getElementById(r.href!.slice(1)) && link(r.href!)))));
const link = (href: string) => { const step = document.getElementById(href.slice(1))!, n = href.slice(8); return el('a', { href, textContent: `${locale === 'bg' ? 'Стъпка' : 'Step'} ${n}`, title: step.querySelector('h3')?.textContent ?? '' }); };

document.addEventListener('assist:answered', (e) => {
  const { box, ask, answer, state, v } = (e as CustomEvent<Shown>).detail;
  if (answer.risks.length) return; // по рискови въпроси – само написаното в рецептата
  const button = el('button', { type: 'button', className: 'btn small secondary', textContent: x('ask') }), note = el('p', { className: 'as-note', textContent: x('ask.note') }), out = el('div', { className: 'as-ai-out' });
  out.setAttribute('role', 'status'); box.append(el('div', { className: 'as-ai' }, button, note, out));
  button.addEventListener('click', async () => {
    if (running.has(box)) return;
    const stop = new AbortController(); running.set(box, stop); button.setAttribute('aria-disabled', 'true'); out.replaceChildren(el('p', { textContent: x('busy') }));
    const fail = (text: string, retry: boolean) => { out.replaceChildren(el('p', { textContent: `${text} ${x('rules')}` })); button.textContent = x('again'); button.hidden = !retry; };
    try {
      const res = await fetch('/api/assist/v1/ask', { method: 'POST', credentials: 'omit', signal: AbortSignal.any([stop.signal, AbortSignal.timeout(45000)]), headers: { 'content-type': 'application/json', 'x-site-language': locale },
        body: JSON.stringify({ slug: recipeId, lang: locale, v, step: state.step, servings: ask.servings ?? state.servings, swaps: state.swaps.map((s) => ({ i: s.i, id: s.id })), q: ask.text }) });
      const body = await res.json().catch(() => null) as (Partial<Reply> & { error?: string }) | null;
      if (!res.ok || !body) { fail(res.status !== 404 && body?.error ? body.error : x('fail'), res.status === 429 || res.status === 503); return; }
      const r = { facts: rows(body.facts), calc: rows(body.calc), suggestions: rows(body.suggestions) };
      button.hidden = true; note.hidden = true;
      out.replaceChildren(el('p', { className: 'as-tag', textContent: x('tag') }), ...(body.found && r.facts.length + r.calc.length + r.suggestions.length ? [el('p', { className: 'as-warn', textContent: x('warn') }), list('facts', r.facts), list('calc', r.calc), list('suggestions', r.suggestions)].filter((n): n is HTMLElement => !!n) : [el('p', { textContent: x('none') })]));
    } catch { if (!stop.signal.aborted) fail(x('fail'), true); } finally { running.delete(box); button.removeAttribute('aria-disabled'); }
  });
});
document.addEventListener('assist:cleared', () => { for (const s of running.values()) s.abort(); running.clear(); });
