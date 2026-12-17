// Настройка на двустепенна защита (TOTP): показва ключа, потвърждава с код и показва кодовете за възстановяване еднократно.
import { api, toast, el } from '/admin/assets/admin.js';

document.querySelector('[data-mfa-start]')?.addEventListener('click', () => setup({}));
// включена защита: смяната на устройството иска паролата и текущия код
document.querySelector('[data-mfa-replace]')?.addEventListener('submit', (e) => {
  e.preventDefault();
  setup({ password: e.target.elements.password.value, code: e.target.elements.code.value });
});
async function setup(proof) {
  try {
    const r = await api('/admin/api/mfa/setup', { json: proof });
    const box = document.getElementById('mfa-box');
    const code = el('input', { type: 'text', id: 'mfa-code', inputmode: 'numeric', autocomplete: 'one-time-code', required: true, maxlength: '7' });
    const qrBox = el('div', { class: 'qr', style: 'background:#fff;display:inline-block;padding:4px;border:1px solid #ccc;border-radius:6px;max-width:260px' });
    qrBox.innerHTML = r.qr; // SVG от сървъра (генериран локално, без външни услуги)
    box.replaceChildren(
      el('p', {}, 'В приложение за удостоверяване (напр. Aegis, 2FAS, Google Authenticator, Microsoft Authenticator) сканирайте QR кода:'),
      qrBox,
      el('p', {}, 'Ако не можете да сканирате, добавете акаунта ръчно с този ключ:'),
      el('p', {}, el('code', { class: 'nowrap' }, r.secret)),
      el('p', { class: 'muted small' }, 'Тип: по време (TOTP), 6 цифри, 30 секунди, SHA-1. Адрес за приложения, които го поддържат: ', el('code', {}, r.uri)),
      el('form', { id: 'mfa-form', style: 'max-width:320px' },
        el('div', { class: 'field' }, el('label', { for: 'mfa-code' }, 'Код от приложението'), code),
        el('button', { class: 'btn', type: 'submit' }, 'Включи защитата')),
    );
    document.getElementById('mfa-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const done = await api('/admin/api/mfa/enable', { json: { code: code.value } });
        box.replaceChildren(
          el('div', { class: 'notice ok', role: 'status' }, 'Двустепенната защита е включена.'),
          el('p', {}, el('strong', {}, 'Кодове за възстановяване – запишете ги на сигурно място. Показват се само сега и всеки важи един път:')),
          el('ul', {}, done.codes.map((c) => el('li', {}, el('code', {}, c)))),
          el('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, 'Записах ги'),
        );
      } catch (err) { toast(err.message, true); }
    });
    code.focus();
  } catch (err) { toast(err.message, true); }
}

// ---- Активни сесии ----
const box = document.querySelector('[data-sessions]');
if (box) {
  const when = (t) => new Date(t).toLocaleString('bg-BG');
  const load = async () => {
    try {
      const { sessions } = await api('/admin/api/sessions', { method: 'GET' });
      box.replaceChildren(el('ul', {}, sessions.map((s) => el('li', {},
        `${s.current ? 'Тази сесия · ' : ''}начало ${when(s.created_at)} · последна активност ${when(s.last_seen_at)} · ${(s.ua || 'неизвестен браузър').slice(0, 60)} `,
        s.current ? null : el('button', { type: 'button', class: 'btn small ghost', onclick: async () => { try { await api('/admin/api/sessions/revoke', { json: { handle: s.handle } }); toast('Сесията е прекратена.'); load(); } catch (e) { toast(e.message, true); } } }, 'Прекрати')))));
    } catch (e) { box.textContent = e.message; }
  };
  load();
  document.querySelector('[data-sessions-others]')?.addEventListener('click', async () => {
    try { const r = await api('/admin/api/sessions/revoke-others', { json: {} }); toast(`Прекратени сесии: ${r.revoked}.`); load(); } catch (e) { toast(e.message, true); }
  });
}
