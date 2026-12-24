// Един указател, който се плъзга до текущия елемент (меню, раздели на рецептата, миниатюри). Мести се само с transform.
export function moveIndicator(box: HTMLElement, to: HTMLElement | null | undefined, kind: 'ind-line' | 'ind-box', around = false): void {
  let ind = box.querySelector<HTMLElement>(':scope > .ind');
  if (!ind && !to?.offsetParent) return; // няма какво да се посочи (напр. затворено меню на телефон)
  if (!ind) {
    ind = document.createElement(box.tagName === 'UL' || box.tagName === 'OL' ? 'li' : 'span');
    ind.className = `ind ${kind}`;
    ind.setAttribute('aria-hidden', 'true');
    ind.setAttribute('role', 'presentation');
    box.append(ind);
    box.classList.add('has-ind');
  }
  if (!to || !to.offsetParent) { ind.classList.remove('is-on'); return; }
  const a = box.getBoundingClientRect(), b = to.getBoundingClientRect();
  const x = b.left - a.left + box.scrollLeft, y = b.top - a.top;
  const first = !ind.classList.contains('is-on');
  if (first) ind.style.transition = 'none'; // първото поставяне е без движение
  ind.style.width = `${Math.round(b.width)}px`;
  if (around) { ind.style.height = `${Math.round(b.height)}px`; ind.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; }
  else ind.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + b.height - 8)}px)`;
  if (first) { void ind.offsetWidth; ind.style.transition = ''; }
  ind.classList.add('is-on');
}
