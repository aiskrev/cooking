// Браузърната част на режим Б: спира незадължителните услуги, пуска ги след съгласие и ги спира при оттегляне.
// Не показва нищо – прозорците са в src/scripts/cookie-consent.ts. Не знае за конкретни доставчици.
//   скриптове – от настройката (registry.ts); добавят се в страницата едва след съгласие за категорията;
//   вградено съдържание – <script type="text/plain" data-consent-service="код">…</script>; за браузъра това е обикновен текст, докато не
//   бъде вмъкнато след съгласие. Не се ползва <template>: Firefox предварително зарежда снимките в него, още преди съгласието.
//   Непознат код никога не се вмъква.
import type { ClientConfig, ClientService } from './types.ts';
import { CONSENT_KEY, makeRecord, nameMatches, readConsent, type Choices, type ConsentState, type DecisionMethod } from './state.ts';

export interface ConsentManager {
  state(): ConsentState;
  decide(method: DecisionMethod, choices?: Choices): ConsentState;
  onChange(fn: (s: ConsentState) => void): void;
}

export function createManager(config: ClientConfig): ConsentManager {
  const byId = new Map(config.list.map((s) => [s.id, s]));
  const running = new Set<string>();
  const listeners: ((s: ConsentState) => void)[] = [];
  let raw: string | null = null;
  let current: ConsentState;

  const read = () => { try { return localStorage.getItem(CONSENT_KEY); } catch { return raw; } };
  const allowed = (s: ClientService) => current.granted.includes(s.category);

  const start = (s: ClientService) => {
    if (running.has(s.id)) return;
    running.add(s.id);
    for (const src of s.scripts) {
      const el = document.createElement('script');
      el.src = src; el.async = true; el.dataset.consentLoaded = s.id;
      document.head.append(el);
    }
  };
  const embeds = () => document.querySelectorAll<HTMLScriptElement>('script[type="text/plain"][data-consent-service]').forEach((src) => {
    const s = byId.get(src.dataset.consentService ?? '');
    const shown = src.nextElementSibling?.matches('[data-consent-embed]') ? src.nextElementSibling : null;
    if (s && allowed(s) && !shown) {
      const box = document.createElement('div');
      box.dataset.consentEmbed = s.id;
      box.innerHTML = src.textContent ?? ''; // само разметка от самия сайт; коментарите на посетителите се показват като текст
      src.after(box);
      running.add(s.id);
    } else if (shown && !(s && allowed(s))) shown.remove();
  });

  /** Изтрива само записите, описани към услугата; имената на необходимите са забранени още при сглобяване (checkServices). */
  const clean = (s: ClientService) => {
    for (const pair of document.cookie ? document.cookie.split('; ') : []) {
      const name = pair.split('=')[0];
      if (s.cookies.some((p) => nameMatches(p, name))) for (const d of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${d}`;
    }
    const wipe = (store: () => Storage, names: string[]) => {
      if (!names.length) return;
      try { const st = store(); for (const k of Object.keys(st)) if (names.some((p) => nameMatches(p, k))) st.removeItem(k); } catch { /* без съхранение */ }
    };
    wipe(() => localStorage, s.local);
    wipe(() => sessionStorage, s.session);
  };

  /** Привежда страницата към текущото съгласие. Работил вече скрипт не може да се „разтовари“ – затова страницата се презарежда. */
  const apply = () => {
    let reload = false;
    for (const s of config.list) {
      if (allowed(s)) { start(s); continue; }
      clean(s);
      if (running.delete(s.id)) {
        document.dispatchEvent(new CustomEvent('consent:withdrawn', { detail: { service: s.id } }));
        reload ||= s.scripts.length > 0;
      }
    }
    embeds();
    if (reload) location.reload();
    else listeners.forEach((fn) => fn(current));
  };
  const refresh = () => { raw = read(); current = readConsent(raw, config); apply(); };

  current = readConsent((raw = read()), config);
  apply();
  // избор в друг раздел и връщане с бутона „Назад“ (страница от паметта на браузъра)
  addEventListener('storage', (e) => { if (e.key === CONSENT_KEY || e.key === null) refresh(); });
  addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });

  return {
    state: () => current,
    decide(method, choices = {}) {
      raw = JSON.stringify(makeRecord(method, choices, config));
      try { localStorage.setItem(CONSENT_KEY, raw); } catch { /* без съхранение изборът важи само за тази страница */ }
      current = readConsent(raw, config);
      apply();
      return current;
    },
    onChange: (fn) => { listeners.push(fn); },
  };
}
