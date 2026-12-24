// Показва карта, закрепена в долния край, без да закрива съдържание: страницата получава място отдолу колкото нейната височина
// (и за превъртането до елемент с фокус). На ниски екрани картата е в началото на страницата и място не е нужно (виж .cookie-card).
const root = document.documentElement;
let watch: ResizeObserver | null = null;

export function showCard(box: HTMLElement): void {
  box.hidden = false;
  root.classList.add('has-cookie-card');
  const fit = () => {
    const pad = getComputedStyle(box).position === 'fixed' ? `${Math.ceil(box.offsetHeight + 24)}px` : '0px';
    // Направо свойствата: CSS променлива в <html> би пресметнала стиловете на цялата страница
    root.style.scrollPaddingBottom = pad; document.body.style.paddingBottom = pad;
  };
  fit();
  watch?.disconnect();
  watch = new ResizeObserver(fit);
  watch.observe(box);
}
export function hideCard(box: HTMLElement): void {
  box.hidden = true;
  watch?.disconnect();
  root.classList.remove('has-cookie-card');
  root.style.scrollPaddingBottom = ''; document.body.style.paddingBottom = '';
}
