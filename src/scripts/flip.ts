// Плавно пренареждане на карти след филтър или подреждане (FLIP с Web Animations): измерва се преди и след смяната и видимите
// карти се плъзгат от старото до новото си място. Нова смяна прекъсва предишната, без да се трупат анимации.
import { still } from './motion-pref';

const DURATION = 240;
const MARGIN = 160; // px извън екрана, за които още има смисъл
const running = new WeakMap<Element, Animation>();

type KeyOf = (el: HTMLElement) => string;
const near = (r: DOMRect) => r.width > 0 && r.bottom > -MARGIN && r.top < innerHeight + MARGIN;

export function flip(items: () => Iterable<HTMLElement>, keyOf: KeyOf, change: () => void): void {
  if (still() || document.hidden || !Element.prototype.animate) { change(); return; }
  const before = new Map<string, DOMRect>();
  for (const el of items()) { const r = el.getBoundingClientRect(); if (near(r)) before.set(keyOf(el), r); } // вкл. докъде е стигнала текущата анимация
  for (const el of items()) running.get(el)?.cancel();
  change();
  const moves: Array<[HTMLElement, DOMRect | undefined, DOMRect]> = [];
  for (const el of items()) { const r = el.getBoundingClientRect(); if (near(r)) moves.push([el, before.get(keyOf(el)), r]); }
  for (const [el, a, b] of moves) {
    const dx = a ? a.left - b.left : 0, dy = a ? a.top - b.top : 0;
    if (a && Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    const from: Keyframe = a ? { transform: `translate(${dx}px, ${dy}px)` } : { opacity: 0 };
    const to: Keyframe = a ? { transform: 'none' } : { opacity: 1 };
    const anim = el.animate([from, to], { duration: a ? DURATION : 180, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)' });
    running.set(el, anim);
  }
}
