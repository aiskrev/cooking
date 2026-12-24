// Смяна на заглавната рецепта в браузъра (без презареждане на страницата и без ново сглобяване на сайта).
// Рецептата се определя от абсолютното време (UTC): интервал = floor(сега / 30 мин), позиция = интервал mod броя.
// Всички посетители с една и съща версия на сайта и верен часовник виждат една и съща рецепта; смяната е в :00 и :30.
// Документация: docs/homepage-hero-rotation.md
import {
  slotAt, nextBoundary, pickForTime, validateManifest, srcsetOf,
  type HeroEntry, type HeroImage, type HeroManifest, type HeroLocale,
} from '../lib/hero-rotation';
import { still } from './motion-pref';

const FETCH_TIMEOUT_MS = 10_000;
const IMAGE_TIMEOUT_MS = 20_000;
const BOUNDARY_SLACK_MS = 250; // малко след границата, за да не се изпревари с милисекунди
const MAX_RETRIES_PER_SLOT = 3;
const RETRY_DELAYS_MS = [15_000, 60_000, 180_000];
const MAX_CLOCK_SKEW_MS = 24 * 3600_000;
const MIN_CLOCK_CORRECTION_MS = 60_000; // по-малки разлики не се поправят (заглавката Date е с точност до секунда)

type State = {
  card: HTMLAnchorElement;
  locale: HeroLocale;
  manifestUrl: string;
  manifest?: HeroManifest;
  currentId: string;
  shownSlot: number;
  fetchedSlot: number;
  generation: number;
  timer?: number;
  retryTimer?: number;
  retries: number;
  retrySlot: number;
  failed: Map<string, number>; // id → интервал, в който снимката не се зареди
  pending?: HTMLElement;
  fetching?: AbortController;
  offset: number; // поправка на часовника на посетителя (ms)
  stopped: boolean;
};

const debug = typeof location !== 'undefined' && new URLSearchParams(location.search).has('hero-debug');
const logged = new Set<string>();
// Събития, които не са грешки: само с ?hero-debug
const QUIET = new Set(['catalog-changed', 'clock-corrected', 'stale-update', 'manifest-entries-dropped']);
/** Кратък запис в конзолата – всяка грешка веднъж (без лични данни). Подробности само с ?hero-debug. */
function report(code: string, detail?: unknown) {
  if (debug) console.debug('[hero-rotation]', code, detail ?? '');
  else if (!QUIET.has(code) && !logged.has(code)) { logged.add(code); console.warn('[hero-rotation]', code); }
}

const now = (s: State) => Date.now() + s.offset;

// Други части на страницата, които ползват същия списък (src/scripts/type-rotation.ts)
type ListListener = (recipes: readonly HeroEntry[], nowMs: number) => void;
const listeners: ListListener[] = [];
let active: State | undefined;
/** Извиква се при всяко изтегляне на списъка и при всяка проверка на часа; веднага – ако списъкът вече е тук. */
export function onHeroList(fn: ListListener): void {
  listeners.push(fn);
  if (active?.manifest) fn(active.manifest.recipes, now(active));
}
function notify(s: State) {
  if (!s.manifest) return;
  for (const fn of listeners) { try { fn(s.manifest.recipes, now(s)); } catch (err) { report('listener-failed', (err as Error)?.message); } }
}

/** Стартира веднъж на страница. Без [data-hero-rotation] (изключена смяна, 0–1 рецепти) не прави нищо. */
export function startHeroRotation(): void {
  const card = document.querySelector<HTMLAnchorElement>('a[data-hero-card][data-hero-rotation]');
  if (!card || card.dataset.heroInit) return;
  card.dataset.heroInit = '1';
  const locale = card.dataset.locale === 'en' ? 'en' : 'bg';
  const manifestUrl = card.dataset.manifest && card.dataset.manifest.startsWith('/') && !card.dataset.manifest.startsWith('//') ? card.dataset.manifest : '/hero-recipes.json';
  const s: State = {
    card, locale, manifestUrl,
    currentId: card.dataset.recipeId ?? '',
    shownSlot: Number.NaN, fetchedSlot: Number.NaN,
    generation: 0, retries: 0, retrySlot: Number.NaN,
    failed: new Map(), offset: 0, stopped: false,
  };
  active = s;
  void refresh(s, 'start');
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check(s, 'visible'); });
  window.addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) { s.stopped = false; void check(s, 'pageshow'); } });
  window.addEventListener('pagehide', (e) => { if ((e as PageTransitionEvent).persisted) stop(s); });
  window.addEventListener('online', () => void check(s, 'online'));
}

function stop(s: State) {
  s.stopped = true;
  clearTimeout(s.timer);
  clearTimeout(s.retryTimer);
  s.fetching?.abort();
  dropPending(s);
}

/** След събуждане/връщане към раздела: пресмята текущия интервал отначало (пропуснатите смени не се повтарят). */
async function check(s: State, why: string) {
  if (s.stopped) return;
  const slot = slotAt(now(s), s.manifest?.intervalMs);
  if (!s.manifest || slot !== s.fetchedSlot) await refresh(s, why);
  else { void apply(s); notify(s); schedule(s); }
}

/** Изтегля списъка (условна заявка: 304, ако не е сменен), после показва рецептата за текущия интервал. */
async function refresh(s: State, why: string) {
  if (s.stopped) return;
  s.fetching?.abort();
  const ctrl = new AbortController();
  s.fetching = ctrl;
  const timeout = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  const started = Date.now();
  try {
    const res = await fetch(s.manifestUrl, { cache: 'no-cache', credentials: 'same-origin', signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`http-${res.status}`);
    const data = await res.json();
    if (s.fetching !== ctrl) return; // заместена от по-нова заявка
    const result = validateManifest(data);
    if (!result.ok) {
      // Непознат формат (напр. стар скрипт и нов списък): статичната/текущата рецепта остава, без презареждане
      report(result.reason === 'unsupported-schema' ? 'unsupported-schema' : 'manifest-invalid', result.reason);
      if (!s.manifest) { stop(s); return; }
    } else {
      if (result.dropped) report('manifest-entries-dropped', result.dropped);
      if (s.manifest && s.manifest.catalogVersion !== result.manifest.catalogVersion) { report('catalog-changed', result.manifest.catalogVersion); s.failed.clear(); }
      s.manifest = result.manifest;
      correctClock(s, res, started, Date.now());
      s.fetchedSlot = slotAt(now(s), s.manifest.intervalMs);
      s.retries = 0;
      if (s.manifest.recipes.length === 0) { report('empty-catalog'); return; }
    }
  } catch (err) {
    if (ctrl.signal.aborted && s.fetching !== ctrl) return;
    report('manifest-load-failed', (err as Error)?.message);
    retryLater(s);
  } finally {
    clearTimeout(timeout);
    if (s.fetching === ctrl) s.fetching = undefined;
  }
  if (s.manifest) { void apply(s, why); notify(s); schedule(s); }
}

/** Ограничен брой опити за интервал; после следващият опит е на следващата граница или при връзка с мрежата. */
function retryLater(s: State) {
  const slot = slotAt(now(s), s.manifest?.intervalMs);
  if (slot !== s.retrySlot) { s.retrySlot = slot; s.retries = 0; }
  if (s.retries >= MAX_RETRIES_PER_SLOT) { schedule(s); return; }
  clearTimeout(s.retryTimer);
  s.retryTimer = window.setTimeout(() => void refresh(s, 'retry'), RETRY_DELAYS_MS[s.retries++]);
}

/** Един таймер до следващата абсолютна граница (:00/:30). Пресмята се наново при всяко пускане. */
function schedule(s: State) {
  if (s.stopped) return;
  clearTimeout(s.timer);
  const t = now(s);
  const delay = Math.max(1000, nextBoundary(t, s.manifest?.intervalMs) - t + BOUNDARY_SLACK_MS);
  s.timer = window.setTimeout(() => void check(s, 'boundary'), delay);
}

/**
 * Поправка на часовника само при голяма разлика: по заглавката Date на свежо изтегления от сървъра отговор
 * (не от междинен кеш – без Age). Без поправка смяната зависи от часовника на посетителя.
 */
function correctClock(s: State, res: Response, t0: number, t1: number) {
  const date = Date.parse(res.headers.get('Date') ?? '');
  const age = Number(res.headers.get('Age') ?? '0');
  if (!Number.isFinite(date) || age > 0 || t1 - t0 > 5000) return;
  const skew = date + (t1 - t0) / 2 - t1;
  if (Math.abs(skew) >= MIN_CLOCK_CORRECTION_MS && Math.abs(skew) <= MAX_CLOCK_SKEW_MS) {
    if (Math.abs(skew - s.offset) >= MIN_CLOCK_CORRECTION_MS) report('clock-corrected', Math.round(skew / 1000));
    s.offset = skew;
  } else if (Math.abs(skew) < MIN_CLOCK_CORRECTION_MS) s.offset = 0;
}

/** Показва рецептата за текущия интервал (ако вече не е тя). Снимката се зарежда изцяло, преди нещо да се смени. */
async function apply(s: State, why = 'tick') {
  const m = s.manifest;
  if (!m || s.stopped) return;
  const slot = slotAt(now(s), m.intervalMs);
  let entry = pickForTime(m.recipes, now(s), m.intervalMs);
  if (!entry) return;
  const stillListed = m.recipes.some((r) => r.id === s.currentId);
  // Нов списък в средата на интервала: текущата рецепта остава до следващата граница, ако още е публикувана
  if (why !== 'start' && why !== 'boundary' && stillListed && s.shownSlot === slot) return;
  // Снимка, която не се зареди в този интервал: без нови опити до следващия (няма безкрайни цикли)
  if (s.failed.get(entry.id) === slot) {
    if (stillListed) return;
    // Текущата е свалена: пробват се следващите, но най-много няколко снимки за интервал (иначе – цикъл при счупени снимки)
    if ([...s.failed.values()].filter((x) => x === slot).length >= MAX_RETRIES_PER_SLOT) return;
    entry = m.recipes.find((r) => s.failed.get(r.id) !== slot);
    if (!entry) return;
  }
  if (entry.id === s.currentId) { s.shownSlot = slot; return; }
  await swapTo(s, entry, slot);
}

function dropPending(s: State) {
  s.pending?.remove();
  s.pending = undefined;
}

/** Строи новия слой (снимка + заглавие + бележка) извън видимото, чака снимката и сменя всичко наведнъж. */
async function swapTo(s: State, entry: HeroEntry, slot: number) {
  const gen = ++s.generation;
  dropPending(s);
  const frame = s.card.querySelector<HTMLElement>('.hero-frame');
  const old = s.card.querySelector<HTMLElement>('[data-hero-layer]:not(.is-entering)');
  if (!frame || !old) return;
  const layer = buildLayer(s, entry);
  s.pending = layer;
  frame.append(layer);
  const img = layer.querySelector('img')!;
  try {
    await loadImage(img);
  } catch (err) {
    if (gen !== s.generation) return;
    dropPending(s);
    s.failed.set(entry.id, slot);
    report('image-failed', entry.id);
    // Снимката може да е от вече махната версия на сайта: списъкът се проверява наново (веднъж)
    if (s.retries < MAX_RETRIES_PER_SLOT) { s.retries++; void refresh(s, 'image-failed'); }
    return;
  }
  // Преди смяната: още ли е тази заявка най-новата, същият ли е интервалът, още ли е в списъка рецептата
  if (gen !== s.generation || s.stopped || !s.manifest || slotAt(now(s), s.manifest.intervalMs) !== slot || !s.manifest.recipes.some((r) => r.id === entry.id)) {
    if (gen === s.generation) dropPending(s);
    report('stale-update', entry.id);
    return;
  }
  commit(s, entry, slot, old, layer);
}

function commit(s: State, entry: HeroEntry, slot: number, old: HTMLElement, layer: HTMLElement) {
  const text = entry[s.locale];
  s.pending = undefined;
  // Връзката (същият елемент – фокусът не се губи) и новият слой се сменят в един кадър
  s.card.href = text.href;
  s.card.dataset.recipeId = entry.id;
  s.currentId = entry.id;
  s.shownSlot = slot;
  layer.removeAttribute('aria-hidden');
  void layer.offsetWidth; // началната прозрачност е приложена → преливането тръгва от 0
  layer.classList.remove('is-entering');
  layer.classList.add('is-in');
  old.setAttribute('aria-hidden', 'true');
  old.removeAttribute('data-hero-layer');
  old.classList.add('is-leaving');
  // Старият слой се маха след преливането (или веднага при намалено движение)
  window.setTimeout(() => old.remove(), still() ? 0 : 700);
  // Други остатъци (напр. прекъснато преливане) не се натрупват
  s.card.querySelectorAll('.hero-frame > .is-leaving').forEach((el) => { if (el !== old) el.remove(); });
}

export function loadImage(img: HTMLImageElement): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), IMAGE_TIMEOUT_MS);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      if (!ok) { reject(new Error('error')); return; }
      // decode() – смяната е без празен кадър; при липса на decode() е достатъчно load
      (img.decode ? img.decode() : Promise.resolve()).then(() => resolve(), () => (img.naturalWidth > 0 ? resolve() : reject(new Error('decode'))));
    };
    if (img.complete && img.naturalWidth > 0) { done(true); return; }
    img.onload = () => done(true);
    img.onerror = () => done(false);
  });
}

/** Снимка от списъка – само с безопасни DOM операции. */
export function buildPicture(image: HeroImage, sizes: string, alt: string, loading: 'eager' | 'lazy'): HTMLPictureElement {
  const picture = document.createElement('picture');
  const source = document.createElement('source');
  source.type = 'image/avif';
  source.setAttribute('sizes', sizes);
  source.setAttribute('srcset', srcsetOf(image.avif, image.widths));
  const img = document.createElement('img');
  img.loading = loading; // преди адреса: иначе браузърът може да започне да тегли веднага
  img.decoding = 'async';
  img.alt = alt;
  img.width = image.width;
  img.height = image.height;
  img.setAttribute('sizes', sizes);
  picture.append(source, img);
  img.setAttribute('srcset', srcsetOf(image.webp, image.widths));
  img.src = image.webp[image.webp.length - 1];
  return picture;
}

/** Нов слой само с безопасни DOM операции (textContent, setAttribute); адресите вече са проверени от validateManifest. */
function buildLayer(s: State, entry: HeroEntry): HTMLElement {
  const text = entry[s.locale];
  const { image } = entry;
  const sizes = s.manifest?.sizes ?? '';
  const layer = document.createElement('span');
  layer.className = 'hero-layer is-entering';
  layer.setAttribute('data-hero-layer', '');
  layer.setAttribute('aria-hidden', 'true');
  const photo = document.createElement('span');
  photo.className = 'photo';
  const picture = buildPicture(image, sizes, text.alt, 'eager');
  photo.append(picture);
  const caption = document.createElement('span');
  caption.className = 'hero-caption';
  const title = document.createElement('span');
  title.setAttribute('data-hero-title', '');
  title.textContent = text.title;
  caption.append(title);
  if (entry.illustrative) {
    const small = document.createElement('small');
    small.textContent = s.card.dataset.note ?? '';
    caption.append(small);
  }
  const go = document.createElement('span'), arrow = document.createElement('span');
  go.className = 'hero-go'; go.setAttribute('aria-hidden', 'true');
  arrow.className = 'btn-arrow'; arrow.textContent = '→';
  go.append(`${s.card.dataset.cta ?? ''} `, arrow);
  caption.append(go);
  layer.append(photo, caption);
  return layer;
}
