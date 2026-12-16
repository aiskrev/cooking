// Показва карта, закрепена в долния край, без да закрива съдържание: страницата получава място отдолу колкото нейната височина
// (и за превъртането до елемент с фокус). На ниски екрани картата е в началото на страницата и място не е нужно (виж .cookie-card).
const root = document.documentElement;
let watch: ResizeObserver | null = null;

export function showCard(box: HTMLElement): void {
  box.hidden = false;
  root.classList.add('has-cookie-card');
  const fit = () => root.style.setProperty('--cookie-pad', getComputedStyle(box).position === 'fixed' ? `${Math.ceil(box.offsetHeight + 24)}px` : '0px');
  fit();
  watch?.disconnect();
  watch = new ResizeObserver(fit);
  watch.observe(box);
}
export function hideCard(box: HTMLElement): void {
  box.hidden = true;
  watch?.disconnect();
  root.classList.remove('has-cookie-card');
  root.style.removeProperty('--cookie-pad');
}
