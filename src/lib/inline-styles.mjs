// Двата малки стила, които се вграждат в <head> (layouts/Base.astro). Текстът им е тук, за да влезе точният му отпечатък
// в политиката за сигурност (astro.config.mjs): друг вграден стил остава забранен.

/** Преходът между страници. Във външния CSS е късно – браузърът решава дали да изчака новата страница още преди да го свали. */
export const VIEW_TRANSITION_CSS = '@view-transition{navigation:auto}';

/** Общите правила за „Намалени“ и „Изключени“. При „Пълни“ стилът е изключен (media="not all") и не тежи на всяко пресмятане. */
const all = (mode) => ['', '::before', '::after'].map((x) => `:root[data-motion='${mode}'] *${x}`).join(',');
export const MOTION_CSS =
  `${all('reduced')}{animation:none!important;transition-property:opacity,color,background-color,border-color,box-shadow!important;transition-duration:140ms!important;transition-delay:0s!important}` +
  `${all('off')}{animation:none!important;transition:none!important}`;

export const INLINE_STYLES = [VIEW_TRANSITION_CSS, MOTION_CSS];
