// Малък вграден скрипт: показва периода за днешния ден в София още при четенето на страницата (без проблясване и разместване),
// после го сменя в полунощ и при връщане към раздела. Смените са сметнати при сглобяването (core.ts → schedule()).
// Отпечатъкът му влиза в политиката за сигурност (astro.config.mjs). Без JavaScript остава изгледът от сглобяването.
export const SEASON_SCRIPT = `(function () {
  var root = document.currentScript.parentElement, timer = 0, list;
  function now() {
    var p = {}, f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    f.formatToParts(Date.now()).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + '-' + p.month + '-' + p.day, left: 86400 - (p.hour * 3600 + p.minute * 60 + +p.second) };
  }
  function update() {
    var t, id = null, i;
    try { t = now(); } catch (e) { return; }
    for (i = 0; i < list.length; i++) if (list[i][0] <= t.day) id = list[i][1];
    clearTimeout(timer);
    timer = setTimeout(update, Math.min(t.left + 1, 3600) * 1000);
    if (id === null || root.getAttribute('data-season-now') === id) return;
    root.setAttribute('data-season-now', id);
    var els = root.querySelectorAll('[data-season-for]');
    for (i = 0; i < els.length; i++) els[i].hidden = els[i].getAttribute('data-season-for') !== id;
    els = root.querySelectorAll('[data-season-link]');
    for (i = 0; i < els.length; i++) if (els[i].getAttribute('data-season-link') === id) els[i].setAttribute('aria-current', 'date'); else els[i].removeAttribute('aria-current');
    if (root.hasAttribute('data-season-hide')) root.hidden = !id;
  }
  list = (root.getAttribute('data-season-schedule') || '').split(',').map(function (x) { return x.split(':'); });
  update();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) update(); });
  addEventListener('pageshow', function (e) { if (e.persisted) update(); });
})();`;
