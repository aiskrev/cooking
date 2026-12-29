// Записът на седмичното меню в браузъра („week-menu“).
import { prune, readMenu, type Menu } from '../lib/menu/model';
import { today } from '../lib/menu/dates';
import { keepGet, keepSet, onKeepChange } from './keep';

export const loadMenu = (): { menu: Menu; damaged: boolean } => readMenu(keepGet('week-menu') ?? (hasRaw() ? null : undefined));
const hasRaw = () => { try { return localStorage.getItem('week-menu') !== null; } catch { return false; } };
/** false – записано е само до затваряне на страницата */
export const saveMenu = (m: Menu): boolean => keepSet('week-menu', undefined, prune(m, today()));
export const onMenuChange = (fn: () => void): void => onKeepChange('week-menu', fn);
