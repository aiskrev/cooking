// „Контрол на качеството“: пускане на проверката, напредък и презареждане след края. Останалото е сървърно изобразено.
import { api, toast } from './admin.js';

const box = document.querySelector('[data-quality-progress]'), form = document.querySelector('[data-quality-run]');
if (box) {
  const stage = box.querySelector('[data-quality-stage]'), bar = box.querySelector('[data-quality-bar]'), cancel = box.querySelector('[data-quality-cancel]');
  let timer = 0, misses = 0;
  const show = (on) => { box.hidden = !on; if (form) form.hidden = on; };
  const paint = (r) => {
    const part = r.steps ? ((r.step - 1 + (r.total ? r.done / r.total : 0)) / r.steps) * 100 : 0, text = r.cancelling ? 'Прекратява се…' : r.steps ? `Проверка ${r.step} от ${r.steps}: ${r.stage}` : 'Започва…';
    bar.value = Math.max(0, Math.min(100, part));
    if (stage.textContent !== text) stage.textContent = text; // екранният четец чува само смяната на етапа, не всяко число
    if (cancel) cancel.disabled = r.cancelling;
  };
  const tick = async () => {
    try {
      const { active } = await api('/admin/api/quality/status', { method: 'GET' }); misses = 0;
      if (!active) { stage.textContent = 'Готово. Страницата се обновява…'; location.reload(); return; }
      paint(active);
    } catch (e) { if (++misses > 5) { stage.textContent = `${e.message} Презаредете страницата, за да видите докъде е проверката.`; return; } }
    timer = setTimeout(tick, 1200);
  };
  const watch = () => { clearTimeout(timer); show(true); timer = setTimeout(tick, 300); };
  if (box.dataset.active) watch();
  cancel?.addEventListener('click', () => { stage.textContent = 'Прекратява се…'; });
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form), modules = fd.getAll('modules'), buttons = [...form.querySelectorAll('button')];
    if (!modules.length) { toast('Изберете поне един модул.', true); form.querySelector('[name=modules]').focus(); return; }
    buttons.forEach((b) => { b.disabled = true; });
    try { await api(form.getAttribute('action'), { json: { mode: e.submitter?.value ?? 'changed', deep: fd.has('deep'), modules } }); stage.textContent = 'Започва…'; bar.value = 0; watch(); cancel?.focus(); }
    catch (err) { toast(err.message, true); }
    finally { buttons.forEach((b) => { b.disabled = false; }); }
  });
}
