// Бутонът „Изненадай ме“: прозорецът се показва веднага, а кодът и рецептите се зареждат чак тогава, за да не тежат на началната страница.
const box = document.querySelector<HTMLDialogElement>('[data-surprise]'), wrap = document.querySelector<HTMLElement>('[data-surprise-open]');
if (box && wrap && typeof box.showModal === 'function') {
  const button = wrap.querySelector('button')!, status = box.querySelector<HTMLElement>('[data-status]')!;
  let opened: (() => void) | undefined, loading = false;
  const load = async () => {
    if (opened) return opened();
    if (loading) return;
    loading = true;
    try { opened = (await import('./surprise')).setup(box); if (box.open) opened(); } catch { status.textContent = box.dataset.fail!; } finally { loading = false; }
  };
  button.addEventListener('click', () => { if (box.open) return; status.textContent = ''; box.showModal(); box.querySelector<HTMLElement>('#surprise-title')!.focus(); void load(); });
  box.querySelector('[data-close]')!.addEventListener('click', () => box.close());
  box.querySelector('form')!.addEventListener('submit', (e) => e.preventDefault());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // щракване извън прозореца
  box.addEventListener('close', () => button.focus());
  wrap.hidden = false;
}
