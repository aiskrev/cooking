// Разходът на външния помощник. Най-високата възможна цена на заявката се заделя ПРЕДИ тя да тръгне, затова едновременни заявки не надхвърлят тавана.
// Всичко е в милионни от долара: цена „4 долара за милион токена“ е 4 милионни за токен.
export const dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
/** Токен е поне един байт от текста; margin е за указанията, които доставчикът добавя за схемата на отговора */
export const worstCost = (price, bytes, outputTokens, margin = 3000) => Math.ceil((bytes + margin) * price.input + outputTokens * price.output);
export const costOf = (price, u) => Math.ceil((u.input + u.cacheWrite * 2 + u.cacheRead) * price.input + u.output * price.output);

export function spent(ctx, t = Date.now()) {
  const day = dayOf(t), sum = (w, v) => ctx.db.get(`SELECT COALESCE(SUM(reserved + spent), 0) AS n FROM assist_spend WHERE ${w}`, v).n;
  return { day: sum('day = ?', day), month: sum('substr(day, 1, 7) = ?', day.slice(0, 7)) };
}
/** Запазва сумата или връща null, когато някой от таваните би бил надхвърлен */
export function reserve(ctx, cfg, amount, t = Date.now()) {
  return ctx.db.tx(() => {
    const now = spent(ctx, t); if (now.day + amount > cfg.daily || now.month + amount > cfg.monthly) return null;
    const day = dayOf(t); ctx.db.run('INSERT INTO assist_spend (day, reserved, calls) VALUES (?, ?, 1) ON CONFLICT(day) DO UPDATE SET reserved = reserved + excluded.reserved, calls = calls + 1', day, amount);
    return { day, amount };
  });
}
/** actual: числото е известно; null – не е (прекъсната заявка) и заделеното остава сметнато за похарчено; 0 – доставчикът не е таксувал */
export function settle(ctx, hold, { actual, usage, ok }) {
  ctx.db.tx(() => {
    if (actual !== null) ctx.db.run('UPDATE assist_spend SET reserved = reserved - ?, spent = spent + ? WHERE day = ?', hold.amount, actual, hold.day);
    ctx.db.run('UPDATE assist_spend SET failed = failed + ?, input_tokens = input_tokens + ?, output_tokens = output_tokens + ? WHERE day = ?', ok ? 0 : 1, usage ? usage.input + usage.cacheRead + usage.cacheWrite : 0, usage?.output ?? 0, hold.day);
  });
}
