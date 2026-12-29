// Входовете „Добави в менюто“: бутонът на рецептата, „Изненадай ме“ (събитието menu:add), любимите и резултатите от търсенето.
// Прозорецът и данните се зареждат чак при натискане.

document.documentElement.setAttribute('data-menu-add', '');
const open = (id: string) => void import('./menu-add').then((m) => m.openAdd(id));
document.addEventListener('menu:add', (e) => { const id = (e as CustomEvent<{ id?: string }>).detail?.id; if (id) open(id); });
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest?.<HTMLElement>('[data-menu-open]');
  if (b) open(b.dataset.menuOpen!);
});

const idFrom = (a: HTMLAnchorElement | null) => (a ? new URL(a.href).pathname.split('/').filter(Boolean).pop() : undefined);
async function decorate(list: Element, item: string, link: string): Promise<void> {
  // текстовете и езикът трябват само в любимите и търсенето; началната и рецептата не ги теглят
  const [{ tMenu }, { locale }] = await Promise.all([import('../i18n/features/menu'), import('../i18n/client')]);
  const run = () => list.querySelectorAll<HTMLElement>(item).forEach((li) => {
    if (li.querySelector('[data-menu-open]')) return;
    const a = li.querySelector<HTMLAnchorElement>(link), id = idFrom(a);
    if (!id) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn secondary small mn-open'; b.dataset.menuOpen = id; b.textContent = tMenu(locale, 'add.open');
    b.setAttribute('aria-label', `${tMenu(locale, 'add.title')}: ${a!.textContent?.trim()}`);
    (li.querySelector('.card-body') ?? li).append(b);
  });
  run();
  new MutationObserver(run).observe(list, { childList: true, subtree: true });
}
const favorites = document.querySelector('[data-fav-grid]'), results = document.getElementById('search-results');
if (favorites) void decorate(favorites, '[data-fav-item]', '.card-title a');
if (results) void decorate(results, ':scope > li', 'a[href*="/recepti/"], a[href*="/recipes/"]');
