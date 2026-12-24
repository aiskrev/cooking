// Малка система за движение (без външни библиотеки): поява при превъртане, заглавка и меню, плъзгачи, „пътешествието“,
// указатели, които се плъзгат, докъде е стигнал читателят, текуща стъпка и бързите бутони на телефон.
// Принципи (подробно: docs/MOTION.md):
//  • Съдържанието никога не зависи от анимацията: скриват се само елементи под видимата част, и то едва когато скриптът работи.
//  • Режимът (пълни/намалени/изключени) идва от motion-pref.ts и важи веднага, без презареждане.
//  • Анимират се само transform и opacity; слушателите на превъртане са пасивни и минават през requestAnimationFrame.
import { paintCounts } from './confirm';
import { moveIndicator } from './indicator';
import { onMotionChange, scrollBehavior, still } from './motion-pref';

const root = document.documentElement;
const phone = window.matchMedia('(max-width: 899px)');

/** Едно изпълнение на кадър, колкото и събития да дойдат */
function perFrame(fn: () => void): () => void {
  let waiting = false;
  return () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; fn(); }); } };
}

// ---------- Заглавка: сянка, височина, меню, прибиране ----------
function setupHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;
  const nav = header.querySelector<HTMLElement>('.main-nav ul');
  const menu = header.querySelector<HTMLElement>('[data-menu]');
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const isOpen = () => toggle?.getAttribute('aria-expanded') === 'true';

  // Височината на реда със знака – за залепените елементи под него (отвореното меню е върху страницата и не се брои)
  // Записва се само при разлика с 4rem от global.css: всяка промяна на --header-h пресмята стиловете на цялата страница.
  let known = 4 * parseFloat(getComputedStyle(root).fontSize);
  const measure = () => { const h = header.offsetHeight; if (!isOpen() && Math.abs(h - known) >= 1) { known = h; root.style.setProperty('--header-h', `${h}px`); } };
  // Указателят под текущата страница; при посочване и фокус се плъзга до посочената
  const point = (to?: HTMLElement | null) => { if (nav) moveIndicator(nav, to ?? nav.querySelector<HTMLElement>('a[aria-current="page"]'), 'ind-line'); };
  measure(); point();
  window.addEventListener('resize', perFrame(() => { measure(); point(); }), { passive: true });
  document.fonts?.ready.then(() => { measure(); point(); });
  nav?.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') point((e.target as HTMLElement).closest<HTMLElement>('a')); });
  nav?.addEventListener('focusin', (e) => point(e.target as HTMLElement));
  nav?.addEventListener('pointerleave', () => point());
  nav?.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget as Node | null)) point(); });

  const open = (on: boolean, focus = false) => {
    if (!menu || !toggle || isOpen() === on) return;
    toggle.setAttribute('aria-expanded', String(on));
    menu.classList.toggle('is-open', on);
    header.classList.remove('is-tucked');
    if (on) requestAnimationFrame(() => point());
    else if (focus) toggle.focus();
  };
  toggle?.addEventListener('click', () => open(!isOpen()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); open(false, true); } });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !header.contains(e.target as Node)) open(false); });
  menu?.addEventListener('focusout', (e) => { const to = e.relatedTarget as Node | null; if (to && !header.contains(to)) open(false); });
  phone.addEventListener?.('change', () => open(false));

  // Телефон: заглавката се прибира при спокойно четене надолу и се връща при първото връщане нагоре
  let last = window.scrollY, travelled = 0;
  const onScroll = perFrame(() => {
    const y = window.scrollY, d = y - last; last = y;
    header.classList.toggle('is-scrolled', y > 8);
    travelled = Math.sign(d) === Math.sign(travelled) ? travelled + d : d;
    if (y < 160 || travelled < -24 || isOpen()) header.classList.remove('is-tucked');
    else if (travelled > 72 && !still()) header.classList.add('is-tucked');
  });
  header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onMotionChange(() => header.classList.remove('is-tucked'));
}

// ---------- Поява при превъртане, веднъж ----------
function setupReveal() {
  if (!('IntersectionObserver' in window)) return;
  // Връщане с „Назад“: страницата е позната, съдържанието е направо на мястото си
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  const again = nav?.type === 'back_forward';
  const limit = window.innerHeight * 0.94;
  const below = (el: Element) => el.getBoundingClientRect().top > limit;
  const watch = (waiting: HTMLElement[], cls: string) => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.remove(cls); io.unobserve(e.target); }
    }, { rootMargin: '500000px 0px -6% 0px' }); // всичко над долния ръб е „стигнато“ – и при скок към котва или бързо превъртане
    for (const el of waiting) { el.classList.add(cls); io.observe(el); }
    // Преди печат и при спиране на анимациите – всичко видимо
    const showAll = () => { for (const el of waiting) el.classList.remove(cls); io.disconnect(); };
    window.addEventListener('beforeprint', showAll);
    onMotionChange((m) => { if (m !== 'full') showAll(); });
  };
  if (still() || again) return;
  // Първо се мери всичко, после се скрива; видимото при зареждане не мига. Забавянето в групите е в global.css.
  const cards = [...document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-group] > *')].filter(below);
  const lines = [...document.querySelectorAll<HTMLElement>('.underlined, [data-draw]')].filter(below);
  watch(cards, 'rv');
  watch(lines, 'is-waiting'); // подчертаването на заглавията и мотивът от шевица се изрисуват, когато влязат в кадър
}

// ---------- Фотографско пътешествие ----------
// На компютър всички кадри стоят на един ред като банер (само CSS). Когато лентата се плъзга хоризонтално (телефон, таблет),
// линията под нея показва докъде е стигнал посетителят. Вертикалното превъртане никога не се задържа.
function setupJourney() {
  document.querySelectorAll<HTMLElement>('[data-journey]').forEach((sec) => {
    const viewport = sec.querySelector<HTMLElement>('[data-journey-viewport]')!;
    const progress = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      sec.classList.toggle('is-scrollable', max > 4);
      if (max > 4) sec.style.setProperty('--jp', (viewport.scrollLeft / max).toFixed(4)); else sec.style.removeProperty('--jp');
    };
    const onScroll = perFrame(progress);
    viewport.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    progress();
  });
}

// ---------- Плъзгачи с карти (бутони „назад/напред“) ----------
function setupRails() {
  document.querySelectorAll<HTMLElement>('[data-rail]').forEach((rail) => {
    const track = rail.querySelector<HTMLElement>('[data-rail-track]')!;
    const prev = rail.querySelector<HTMLButtonElement>('[data-rail-prev]');
    const next = rail.querySelector<HTMLButtonElement>('[data-rail-next]');
    const step = () => Math.max(track.clientWidth * 0.8, 240);
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
    };
    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: scrollBehavior() }));
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: scrollBehavior() }));
    track.addEventListener('scroll', perFrame(sync), { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  });
}

// ---------- Раздели на рецептата: текущият и указателят под него ----------
function setupPageNav() {
  const nav = document.querySelector<HTMLElement>('.page-nav');
  const list = nav?.querySelector<HTMLElement>('ul');
  if (!nav || !list) return;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const sections = links.map((a) => document.getElementById(a.hash.slice(1))).filter((s): s is HTMLElement => !!s);
  if (!sections.length) return;
  // Точката за измерване на раздел: залепените съставки се мерят по мрежата, в която са (иначе „стоят“ винаги горе),
  // а „Приготвяне“ – по първата стъпка (съставките и стъпките започват на един ред на компютър).
  const anchor = (s: HTMLElement) => (getComputedStyle(s).position === 'sticky' ? s.parentElement ?? s : s.querySelector<HTMLElement>('.step') ?? s);
  let shown: HTMLAnchorElement | undefined;
  const update = (force = false) => {
    const line = window.innerHeight * 0.35;
    // Текущ е разделът с най-долно начало, което вече е над линията на 35% от екрана
    let current: HTMLElement | undefined;
    let best = -Infinity;
    for (const s of sections) {
      const top = anchor(s).getBoundingClientRect().top;
      if (top <= line && top >= best) { best = top; current = s; }
    }
    const active = links.find((a) => current && a.hash === `#${current.id}`);
    if (active === shown && !force) return;
    shown = active;
    links.forEach((a) => {
      a.classList.toggle('is-active', a === active);
      if (a === active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
    moveIndicator(list, active, 'ind-line');
  };
  window.addEventListener('scroll', perFrame(() => update()), { passive: true });
  window.addEventListener('resize', perFrame(() => update(true)), { passive: true });
  update();
}

// ---------- Рецепта: докъде е стигнал читателят, текуща стъпка, продукти, бързи бутони ----------
function setupRecipe() {
  const recipe = document.querySelector<HTMLElement>('[data-recipe]');
  if (!recipe) return;
  const line = document.querySelector<HTMLElement>('[data-read-line]');
  const steps = [...recipe.querySelectorAll<HTMLElement>('[data-step]')];
  const method = recipe.querySelector<HTMLElement>('.method');
  const ingredients = recipe.querySelector<HTMLElement>('.ingredients');
  const bar = document.querySelector<HTMLElement>('[data-quick-bar]');
  const head = recipe.querySelector<HTMLElement>('.recipe-head .actions');

  const update = () => {
    const vh = window.innerHeight;
    if (line) {
      const r = recipe.getBoundingClientRect();
      const total = Math.max(1, r.height - vh * 0.6);
      line.style.setProperty('--read', Math.min(1, Math.max(0, -r.top / total)).toFixed(4));
    }
    // Стъпка, чието начало е минало средата на екрана; извън „Приготвяне“ – никоя
    const m = method?.getBoundingClientRect();
    let current: HTMLElement | undefined;
    if (m && m.top < vh * 0.55 && m.bottom > vh * 0.25) for (const s of steps) { if (s.getBoundingClientRect().top <= vh * 0.55) current = s; else break; }
    for (const s of steps) s.classList.toggle('is-current', s === current);
    if (bar && head) bar.classList.toggle('is-on', head.getBoundingClientRect().bottom < 0 && recipe.getBoundingClientRect().bottom > vh * 0.5);
  };
  // Продуктите остават до стъпките само ако се побират изцяло – иначе се превъртат със страницата
  const fit = () => { if (ingredients) ingredients.classList.toggle('is-sticky', ingredients.offsetHeight < window.innerHeight - 150); };
  window.addEventListener('scroll', perFrame(update), { passive: true });
  window.addEventListener('resize', perFrame(() => { fit(); update(); }), { passive: true });
  if (ingredients && 'ResizeObserver' in window) new ResizeObserver(fit).observe(ingredients);
  fit(); update();
}

setupHeader();
setupReveal();
setupJourney();
setupRails();
setupPageNav();
setupRecipe();

paintCounts();
window.addEventListener('storage', () => paintCounts());
window.addEventListener('pageshow', (e) => { if (e.persisted) paintCounts(); });
