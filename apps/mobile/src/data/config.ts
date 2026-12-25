import Constants from 'expo-constants';
const extra = (Constants.expoConfig?.extra ?? {}) as { contentBase?: string; linkHosts?: string[]; variant?: string; measure?: boolean };
export const CONTENT_BASE = (extra.contentBase ?? 'https://recipes.ai-commercestudio.com').replace(/\/+$/, '');
export const LINK_HOSTS = extra.linkHosts ?? ['recipes.ai-commercestudio.com'];
/** Адресът за споделяне и за отваряне в браузъра е винаги истинският сайт, откъдето и да идват данните. */
export const SITE = `https://${LINK_HOSTS[0]}`;
export const VARIANT = extra.variant ?? 'production';
/** Времената се пишат в системния дневник само във варианта с тестов сървър (docker/measure.sh). */
export const mark = (name: string, since?: number): void => { if (extra.measure) console.log(`[мярка] ${name}${since === undefined ? '' : `: ${(performance.now() - since).toFixed(1)} ms`}`); };
export function timed<T>(name: string, run: () => T): T { const at = performance.now(); const r = run(); mark(name, at); return r; }
