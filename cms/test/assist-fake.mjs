// Локален фалшив доставчик за тестовете на F07: истински HTTP сървър на 127.0.0.1 с формата на Messages API. Не е изкуствен интелект и не се свързва с никого.
import http from 'node:http';
export async function fakeProvider({ port = 0, host = '127.0.0.1' } = {}) {
  const f = { calls: [], reply: null, active: 0, peak: 0 };
  /** Обичайният отговор; reply(body) може да върне { status, body, headers, delay, raw } */
  f.message = (data, o = {}) => ({ status: 200, headers: { 'request-id': 'req_test_1' }, body: { id: 'msg_test', type: 'message', role: 'assistant', content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data) }], stop_reason: o.stop ?? 'end_turn', usage: { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, ...o.usage } } });
  const server = http.createServer(async (req, res) => {
    let text = ''; for await (const c of req) text += c;
    const body = JSON.parse(text); f.calls.push({ url: req.url, method: req.method, headers: req.headers, body, text }); f.active++; f.peak = Math.max(f.peak, f.active); res.on('close', () => { f.active--; }); // и когато клиентът е прекъснал
    const r = await f.reply(body); if (r.delay) await new Promise((d) => setTimeout(d, r.delay));
    if (r.drop) { req.socket.destroy(); return; }
    res.writeHead(r.status ?? 200, { 'content-type': 'application/json', ...r.headers }); res.end(r.raw ?? JSON.stringify(r.body));
  });
  await new Promise((d) => server.listen(port, host, d));
  f.url = `http://127.0.0.1:${server.address().port}`; f.close = () => new Promise((d) => { server.closeAllConnections(); server.close(d); });
  return f;
}
export const error = (status, type, headers = {}) => ({ status, headers, body: { type: 'error', error: { type, message: 'тестова грешка' } } });
