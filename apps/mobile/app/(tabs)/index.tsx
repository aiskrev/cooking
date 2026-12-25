import * as Network from 'expo-network';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Summary } from '../../src/core/contract';
import { homeAt, nextChange, onlyAvailable } from '../../src/core/home';
import { catalog } from '../../src/data/catalog';
import { timed } from '../../src/data/config';
import { useLive } from '../../src/data/db';
import { onDevice } from '../../src/data/offline';
import { Card, openRecipe, Shelf, useMeta } from '../../src/ui/cards';
import { Btn, Chip, Icon, Photo, Txt } from '../../src/ui/kit';
import { radius, space, useUi } from '../../src/ui/theme';

/** Моментът, за който е подборът: сменя се на :00 и :30 и веднъж при връщане, никога докато човек докосва екрана. */
function useSlot(touching: { current: boolean }): number {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => {
    let t: ReturnType<typeof setTimeout>;
    const plan = () => { clearTimeout(t); t = setTimeout(() => { if (touching.current) { t = setTimeout(plan, 2000); return; } setNow(Date.now()); plan(); }, Math.max(500, nextChange(Date.now()) - Date.now() + 50)); };
    const check = () => { setNow((old) => (nextChange(old) !== nextChange(Date.now()) ? Date.now() : old)); plan(); };
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => { clearTimeout(t); sub.remove(); };
  }, [touching]));
  return now;
}

export default function Home() {
  const { c, t, locale } = useUi(); const meta = useMeta();
  const { width, height } = useWindowDimensions();
  const { top, left, right } = useSafeAreaInsets();
  const net = Network.useNetworkState();
  const offline = net.isConnected === false;
  const touching = useMemo(() => ({ current: false }), []);
  const now = useSlot(touching);
  const cat = useLive(['catalog', 'settings'], () => catalog(locale), [locale]);
  // Търсенето, голямата снимка и първият ред излизат веднага; останалите редове са под екрана и се чертаят след тях.
  const [below, setBelow] = useState(false);
  useEffect(() => { let t: ReturnType<typeof setTimeout>; const f = requestAnimationFrame(() => { t = setTimeout(() => setBelow(true), 0); }); return () => { cancelAnimationFrame(f); clearTimeout(t); }; }, []);
  const view = useLive(['offline'], () => timed('подборът за началния екран', () => {
    const { home } = cat.head;
    const p = homeAt(home, cat.list, now);
    const ok = (id: string) => { const i = cat.byId.get(id)?.image; return !!i && onDevice(i[0]); };
    const pool = cat.list.map((r) => r.id).filter(ok);
    const get = (ids: readonly string[], keep = offline) => (keep ? onlyAvailable(ids, ok, pool) : ids).map((id) => cat.byId.get(id)).filter((r): r is Summary => !!r);
    // Без интернет плочките с точно определена колекция не се подменят с друга – секцията просто не се показва.
    const own = (ids: string[]) => (offline ? ids.filter(ok) : ids).map((id) => cat.byId.get(id)!).filter(Boolean);
    return {
      hero: get(p.hero ? [p.hero] : [])[0], featured: get(p.featured), traditional: own([...p.traditional, ...home.traditionalGrid]),
      christmas: p.christmas.filter((x) => !offline || ok(x.id)).map((x) => ({ key: x.key, r: cat.byId.get(x.id)! })),
      types: p.types.filter((x) => !offline || ok(x.id)).map((x) => cat.byId.get(x.id)!), fine: own(home.fine), latest: own(home.latest),
      cuisines: cat.head.facets.find((f) => f.key === 'cuisine')?.options ?? [],
    };
  }), [cat, now, offline]);
  const inner = width - left - right;
  const land = width > height;
  // Търсенето е преди снимката, за да се вижда без превъртане (двете пробвани подредби: docs/mobile/screens/nachalen-ekran-a-b.webp).
  const heroH = Math.min(height * (land ? 0.6 : 0.3), inner * 0.62);
  const h = view.hero;
  const ask = (
    <View style={{ paddingHorizontal: space.m, gap: space.m }}>
      <Txt v="h1">{t('home.ask')}</Txt>
      <Pressable testID="home-search" accessibilityRole="search" accessibilityLabel={t('home.search')} onPress={() => router.navigate({ pathname: '/discover', params: { focus: String(Date.now()) } })} style={{ minHeight: 52, borderRadius: radius, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
        <Icon name="search" color={c.muted} size={20} /><Txt color={c.muted} style={{ flex: 1 }}>{t('home.search')}</Txt>
      </Pressable>
      <Btn testID="home-pantry" label={t('search.pantry')} icon="pot" onPress={() => router.push('/pantry')} style={{ alignSelf: 'flex-start' }} />
      {offline ? <Txt v="small" color={c.copper} accessibilityLiveRegion="polite">{t('offline.banner')}</Txt> : null}
    </View>
  );
  const hero = h ? (
    <Pressable testID="home-hero" accessibilityRole="link" accessibilityLabel={`${h.title}. ${meta(h)}`} onPress={() => openRecipe(h.id)} style={{ paddingHorizontal: space.m, gap: 10, flexDirection: land ? 'row' : 'column' }}>
      <Photo path={h.image?.[0]} style={{ height: heroH, borderRadius: radius, ...(land ? { flex: 1 } : {}) }} decorative />
      <View style={{ gap: 4, ...(land ? { flex: 1, justifyContent: 'center', paddingLeft: space.m } : {}) }}><Txt v="display">{h.title}</Txt><Txt v="small" color={c.muted}>{meta(h)}</Txt><Txt v="small" color={c.muted} numberOfLines={3}>{h.description}</Txt></View>
    </Pressable>
  ) : null;
  return (
    <ScrollView testID="home" onTouchStart={() => { touching.current = true; }} onTouchEnd={() => { touching.current = false; }} onTouchCancel={() => { touching.current = false; }} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: 32, paddingLeft: left, paddingRight: right, gap: space.xl }}>
      {ask}{hero}
      {h && h.photos > 1 ? <View style={{ paddingHorizontal: space.m }}><Btn testID="home-frames" label={t('home.frames')} icon="book" onPress={() => router.push({ pathname: '/gallery/[id]', params: { id: h.id } })} /></View> : null}
      <Shelf title={t('home.featured')} items={view.featured} wide />
      {below ? <>
      {view.christmas.length ? (
        <View style={{ gap: 12, paddingHorizontal: space.m }}>
          <Txt v="h2">{t('home.xmas')}</Txt>
          <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>{view.christmas.map(({ key, r }) => {
            const w = Math.max(150, (inner - space.m * 2 - 14) / 2);
            return <View key={key} style={{ gap: 8, width: w }}><Txt v="small" color={c.copper}>{t(key === 'bgxmas' ? 'home.bgxmas' : 'home.intlxmas')}</Txt><Card r={r} width={w} ratio={1} /></View>;
          })}</View>
        </View>
      ) : null}
      <Shelf title={t('home.traditional')} items={view.traditional} wide />
      <Shelf title={t('home.types')} items={view.types} />
      <View style={{ gap: 12, paddingHorizontal: space.m }}>
        <Txt v="h2">{t('home.cuisines')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{view.cuisines.map((o) => <Chip key={o.id} label={o.label} onPress={() => router.navigate({ pathname: '/discover', params: { facet: 'cuisine', option: o.id, focus: '' } })} />)}</View>
      </View>
      <Shelf title={t('home.fine')} items={view.fine} />
      <Shelf title={t('home.latest')} items={view.latest} />
      </> : null}
    </ScrollView>
  );
}
