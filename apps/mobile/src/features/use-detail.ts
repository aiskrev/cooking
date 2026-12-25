import { useEffect, useState } from 'react';
import type { Detail, Locale } from '../core/contract';
import { cachedDetail, loadDetail, summary } from '../data/catalog';
import { useLive } from '../data/db';

export type DetailState = { state: 'ok'; detail: Detail; stale: boolean } | { state: 'loading' | 'gone' | 'error' | 'other-language' };
export function useDetail(locale: Locale, id: string): DetailState & { retry: () => void } {
  const [tries, setTries] = useState(0);
  const cached = useLive(['catalog'], () => cachedDetail(locale, id), [locale, id]);
  const known = useLive(['catalog'], () => (summary(locale, id) ? 'yes' : summary(locale === 'bg' ? 'en' : 'bg', id) ? 'other' : 'no'), [locale, id]);
  const [remote, setRemote] = useState<{ key: string; value: DetailState } | null>(null);
  const key = `${locale}/${id}/${tries}`;
  useEffect(() => {
    if (cached || known !== 'yes') return;
    let live = true;
    loadDetail(locale, id).then((r) => live && setRemote({ key, value: { state: 'ok', ...r } }), (e) => live && setRemote({ key, value: { state: (e as Error).message === 'unpublished' ? 'gone' : 'error' } }));
    return () => { live = false; };
  }, [cached, known, locale, id, key]);
  const value: DetailState = known === 'no' ? { state: 'gone' } : known === 'other' ? { state: 'other-language' } : cached ? { state: 'ok', detail: cached, stale: false } : remote?.key === key ? remote.value : { state: 'loading' };
  return { ...value, retry: () => setTries((n) => n + 1) };
}
