// Бисквитки на всяка страница. Известието е част от общия скрипт; центърът за съгласие е отделен файл и се тегли само когато го има в
// страницата (режим Б), за да не прави днешният сайт излишни заявки.
import './storage-cleanup';
import './cookie-notice';
if (document.querySelector('[data-consent-dialog]')) void import('./cookie-consent');
