// Проверка на отговора след доставчика. Приема се само точната схема; фактът трябва да е дословен откъс от посочения източник, сметнатото – ред, който сървърът сам е сметнал.
// Твърдение за безопасност отказва целия отговор; предложение с число, единица, адрес или рискова тема отпада.
import { CLAIM, risksOf } from '../../../src/lib/assist/risk.ts';

const MAX = { facts: 6, calculated: 40, suggestions: 3, quote: 700, suggestion: 400, total: 4000 };
const plain = (s) => s.normalize('NFC').replace(/[„“”«»"]/g, '"').replace(/[‘’]/g, "'").replace(/[‐‑‒–—]/g, '-').replace(/\s+/g, ' ').trim();
const exact = (o, keys) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every((k) => Object.hasOwn(o, k));
const MARKUP = /[<>]|https?:|www\.|\]\(|javascript:|\p{Cc}/iu;
/** Число с цифри, дроб или дума пред мярка („три дни“, „half an hour“) */
const NUMBER = /\p{N}|(?<!\p{L})(?:един|една|едно|два|две|три|четири|пет|шест|седем|осем|девет|десет|двайсет|двадесет|трийсет|тридесет|половин|няколко|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|half an?|a few|several|an?)\s+(?:\p{L}+\s+)?(?:минут|час|дни|ден|денонощ|седмиц|месец|градус|грам|литър|лъжиц|minute|hour|day|week|month|degree|gram|litre|liter|spoon|cup)/iu;

/** { ok, answer } или { ok: false, why }; m е от material() */
export function verify(m, raw) {
  const bad = (why) => ({ ok: false, why });
  if (!exact(raw, ['facts', 'calculated', 'suggestions', 'found']) || typeof raw.found !== 'boolean' || ![raw.facts, raw.calculated, raw.suggestions].every(Array.isArray)) return bad('schema');
  if (raw.facts.length > MAX.facts || raw.calculated.length > MAX.calculated || raw.suggestions.length > MAX.suggestions) return bad('too-many');
  if (raw.facts.some((f) => !exact(f, ['quote', 'source']) || typeof f.quote !== 'string' || typeof f.source !== 'string') || raw.calculated.some((c) => typeof c !== 'string') || raw.suggestions.some((s) => !exact(s, ['text', 'topic']) || typeof s.text !== 'string')) return bad('schema');
  if (raw.facts.some((f) => f.quote.length > MAX.quote) || raw.suggestions.some((s) => s.text.length > MAX.suggestion) || JSON.stringify(raw).length > MAX.total) return bad('too-long');
  if ([...raw.facts.map((f) => f.quote), ...raw.suggestions.map((s) => s.text)].some((t) => CLAIM.test(t))) return bad('safety-claim');
  let dropped = 0; const facts = [], calc = [], suggestions = [];
  for (const f of raw.facts) {
    const src = m.sources.get(f.source), q = plain(f.quote);
    // границите на откъса са граници на думи: „5 минути“ не е дословно от „15 минути“
    const at = src && q.length >= 2 ? ` ${plain(src.text)} `.search(new RegExp(`(?<![\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u')) : -1;
    if (at < 0 || MARKUP.test(q)) { dropped++; continue; }
    if (!facts.some((y) => y.text === f.quote.trim())) facts.push({ text: f.quote.trim(), ref: src.ref });
  }
  for (const id of new Set(raw.calculated)) { const line = /^C\d{1,3}$/.test(id) ? m.calc[Number(id.slice(1)) - 1] : undefined; if (line) calc.push({ text: line }); else dropped++; }
  for (const s of raw.suggestions) { const t = s.text.trim(); if (t.length < 3 || NUMBER.test(t) || MARKUP.test(t) || risksOf(t).length) dropped++; else suggestions.push({ text: t }); }
  if (!facts.length && !calc.length && !suggestions.length) return raw.found && dropped ? bad('unsupported') : { ok: true, answer: { found: false, facts, calc, suggestions }, dropped };
  return { ok: true, answer: { found: true, facts, calc, suggestions }, dropped };
}
