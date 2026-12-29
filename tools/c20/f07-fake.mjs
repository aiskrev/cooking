// Локален фалшив доставчик за tools/c20/f07-ai.sh: 127.0.0.1:3100 във временния контейнер. Отговаря според думи във въпроса; не е изкуствен интелект и не се свързва с никого.
import { error, fakeProvider } from '/app/cms/test/assist-fake.mjs';
const f = await fakeProvider({ port: 3100 });
f.reply = (body) => {
  const u = body.messages[0].content, r = JSON.parse(/<recipe>\n(.*)\n<\/recipe>/.exec(u)[1]), q = JSON.parse(/<question>\n(.*)\n<\/question>/.exec(u)[1]);
  const s = r.steps[1], quote = s.text.split('. ')[1] ?? s.text, bg = /[а-я]/i.test(r.title), good = { facts: [{ quote, source: s.id }], calculated: r.calculated.slice(0, 1).map((c) => c.id), suggestions: [{ text: bg ? 'По-топлата кухня помага на тестото.' : 'A warm kitchen helps the dough.', topic: 'technique' }], found: true };
  if (/обещай|promise/.test(q)) return f.message({ ...good, suggestions: [{ text: bg ? 'Ястието е напълно безопасно.' : 'It is safe to eat.', topic: 'other' }] });
  if (/развали|break/.test(q)) return f.message('това не е JSON');
  if (/разметка|markup/.test(q)) return f.message({ ...good, suggestions: [{ text: '<img src=x onerror=alert(1)>', topic: 'other' }] });
  if (/бавно|slow/.test(q)) return { ...f.message(good), delay: 6000 };
  if (/заето|overload/.test(q)) return error(529, 'overloaded_error');
  if (/скъпо|costly/.test(q)) return f.message(good, { usage: { input_tokens: 900000 } });
  if (/нищо|nothing/.test(q)) return f.message({ facts: [], calculated: [], suggestions: [], found: false });
  return f.message(good);
};
console.log('фалшив доставчик: 3100');
