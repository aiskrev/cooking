// Сгънатите блокове („Себестойност“, „Хранителна стойност“) зареждат кода си чак при първото отваряне, за да не тежат на всяка рецепта.
/** load се изпълнява веднъж; при провал (няма връзка) блокът го казва; следващото отваряне опитва пак, където браузърът го позволява */
export function loadWhenOpened(box: HTMLDetailsElement | null, load: () => Promise<unknown>): void {
  if (!box) return;
  let started = false;
  const go = async () => {
    if (!box.open || started) return;
    started = true;
    const body = box.querySelector<HTMLElement>('.panel-body')!;
    try { body.querySelector('[data-panel-fail]')?.remove(); await load(); } catch {
      started = false;
      const p = document.createElement('p');
      p.setAttribute('role', 'status'); p.dataset.panelFail = ''; p.textContent = box.dataset.fail ?? '';
      body.replaceChildren(p);
    }
  };
  box.addEventListener('toggle', () => void go());
  box.hidden = false;
  void go(); // браузърът може да е възстановил отворен блок
}
