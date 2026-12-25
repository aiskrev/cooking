import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Locale } from '../../src/core/contract';
import { useDetail } from '../../src/features/use-detail';
import { Zoom } from '../../src/features/zoom';
import { Btn, Empty, IconBtn, Photo, Txt } from '../../src/ui/kit';
import { goBack } from '../../src/ui/navigate';
import { space, useUi } from '../../src/ui/theme';

/** „Рецептата в кадри“: готовото ястие, после снимките в реда от сайта. Без бутон за сваляне. */
export default function Gallery() {
  const { t, locale: ui, reduceMotion } = useUi();
  const p = useLocalSearchParams<{ id: string; lang?: string; at?: string }>();
  const locale: Locale = p.lang === 'bg' || p.lang === 'en' ? p.lang : ui;
  const d = useDetail(locale, p.id);
  const { width, height } = useWindowDimensions();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const [at, setAt] = useState(Number(p.at) || 0);
  const white = '#f7f1e7';
  if (d.state !== 'ok') return <View style={{ flex: 1, justifyContent: 'center' }}>{d.state === 'loading' ? <ActivityIndicator /> : <Empty text={t(d.state === 'error' ? 'recipe.noText' : 'recipe.gone')}><Btn label={t('common.back')} onPress={goBack} /></Empty>}</View>;
  const cover = d.detail.cover ?? 0;
  const order = [cover, ...d.detail.photos.map((_, i) => i).filter((i) => i !== cover)];
  const n = Math.min(at, order.length - 1); const photo = d.detail.photos[order[n]];
  const move = (by: number) => setAt(Math.min(order.length - 1, Math.max(0, n + by)));
  const land = width > height; // легнал телефон: снимката взима височината, а описанието минава на реда със стрелките
  const w = width - left - right, h = height - top - bottom - (land ? 56 : 200);
  return (
    <View testID="gallery-screen" style={{ flex: 1, backgroundColor: '#12100e', paddingTop: top, paddingBottom: bottom, paddingLeft: left, paddingRight: right }}>
      <StatusBar style="light" />
      <View style={[{ flexDirection: 'row', alignItems: 'center', zIndex: 2 }, land && { position: 'absolute', top, left, maxWidth: 200 }]}><IconBtn testID="gallery-close" icon="close" color={white} label={t('photo.close')} onPress={goBack} /><Txt testID="gallery-count" v="small" color={white} style={land ? undefined : { flex: 1 }} accessibilityLiveRegion="polite">{t('photo.of', { n: n + 1, m: order.length })}</Txt></View>
      <View style={{ flex: 1, overflow: 'hidden', justifyContent: 'center' }}><Zoom width={w} height={Math.max(120, h)} onSwipe={move} reduceMotion={reduceMotion} resetKey={String(n)}><Photo src={photo.src} width={1600} alt={photo.alt} fit="contain" style={{ flex: 1, backgroundColor: 'transparent' }} /></Zoom></View>
      {land ? null : <View style={{ paddingHorizontal: space.m, minHeight: 78, justifyContent: 'center' }}><Txt v="small" color={white} style={{ textAlign: 'center' }} numberOfLines={4}>{photo.caption ?? photo.alt}</Txt></View>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.m }}><IconBtn testID="gallery-prev" icon="back" color={n ? white : '#585047'} label={t('cook.prev')} onPress={() => move(-1)} /><Txt v="small" color={land ? white : '#c9bdae'} numberOfLines={land ? 2 : undefined} style={{ alignSelf: 'center', flex: 1, textAlign: 'center' }}>{land ? (photo.caption ?? photo.alt) : t('photo.hint')}</Txt><IconBtn testID="gallery-next" icon="next" color={n < order.length - 1 ? white : '#585047'} label={t('cook.next')} onPress={() => move(1)} /></View>
    </View>
  );
}
