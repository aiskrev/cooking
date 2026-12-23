// Управление на потребителите: роля, право за публикуване, изключване, нова парола, прекратяване на сесии.
import { api, toast, confirmDialog, promptDialog } from '/admin/assets/admin.js';

const reload = () => setTimeout(() => location.reload(), 500);
const post = async (url, json, ok, back) => { try { await api(url, { json }); toast(ok); reload(); } catch (e) { back?.(); toast(e.message, true); } };

document.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-user-role]');
  if (sel) post(`/admin/api/users/${sel.dataset.userRole}`, { role: sel.value }, 'Ролята е променена. Потребителят трябва да влезе отново.', () => { for (const o of sel.options) o.selected = o.defaultSelected; });
  const chk = e.target.closest('[data-user-publish]');
  if (chk) post(`/admin/api/users/${chk.dataset.userPublish}`, { can_publish: chk.checked }, chk.checked ? 'Правото за публикуване е дадено.' : 'Правото за публикуване е отнето.', () => { chk.checked = chk.defaultChecked; });
});
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-user-toggle]');
  if (t) {
    const to = t.dataset.to;
    if (!(await confirmDialog(to === 'disabled' ? 'Да се изключи ли акаунтът? Всички негови сесии се прекратяват веднага.' : 'Да се включи ли акаунтът?', { ok: to === 'disabled' ? 'Изключи' : 'Включи', danger: to === 'disabled' }))) return;
    post(`/admin/api/users/${t.dataset.userToggle}`, { status: to }, 'Готово.');
  }
  const p = e.target.closest('[data-user-pass]');
  if (p) {
    const pw = await promptDialog('Нова начална парола (поне 12 знака). Потребителят ще трябва да я смени при следващия вход.', '', { ok: 'Задай', label: 'Парола', type: 'password' });
    if (pw) post(`/admin/api/users/${p.dataset.userPass}/password`, { password: pw }, 'Паролата е сменена; сесиите са прекратени.');
  }
  const r = e.target.closest('[data-user-revoke]');
  if (r && (await confirmDialog('Да се прекратят ли всички сесии на потребителя?', { ok: 'Прекрати', danger: true }))) post(`/admin/api/users/${r.dataset.userRevoke}/sessions/revoke`, {}, 'Сесиите са прекратени.');
});
