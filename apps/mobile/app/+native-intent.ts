import { LINK_HOSTS } from '../src/data/config';
import { parseLink } from '../src/core/links';

/** Адрес от сайта отваря рецептата на езика на адреса; непознат адрес отваря началния екран. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  const link = parseLink(path, LINK_HOSTS);
  if (link) return `/recipe/${link.id}?lang=${link.locale}${link.step ? `&step=${link.step}` : ''}`;
  return /^https?:/.test(path) ? '/' : path;
}
