import type { Profile } from '../data/profile';
import type { Tr } from '../ui/strings';

const two = (n: number) => String(n).padStart(2, '0');
const clockAt = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}${d.toDateString() === new Date().toDateString() ? '' : `, ${two(d.getDate())}.${two(d.getMonth() + 1)}`}`; };
/** Едно изречение за състоянието; същото стои и в настройките */
export const statusText = (t: Tr, p: Profile): string => { const at = p.account?.done ?? 0; return p.phase === 'done' || (p.phase === 'idle' && at) ? t('profile.st.done', { at: clockAt(at) }) : t(`profile.st.${p.phase}`); };
