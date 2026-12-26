// „Продължете готвенето“ на началната страница: кодът и речникът се теглят само ако в браузъра има започнато готвене.
// Иначе всяко отваряне на началната би чакало за нещо, което не се показва.
const PREFIX = 'cook-session';
let started = false;
const start = () => { if (!started) { started = true; void import('./home-resume'); } };
const any = () => { try { return Object.keys(localStorage).some((k) => k.startsWith(PREFIX)); } catch { return false; } };
const look = () => { if (any()) start(); };
look();
// друг раздел е започнал готвене; връщане с бутона „Назад“
window.addEventListener('storage', (e) => { if (e.key?.startsWith(PREFIX)) start(); });
window.addEventListener('pageshow', look);
