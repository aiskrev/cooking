import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import type { Summary } from '../core/contract';
import { Photo, Txt } from './kit';
import { minutes } from './strings';
import { radius, space, useUi } from './theme';

export const openRecipe = (id: string) => router.push({ pathname: '/recipe/[id]', params: { id } });
export const useMeta = () => { const { t } = useUi(); return (r: Summary) => [r.category, r.minutes ? minutes(t, r.minutes) : t('recipe.unknownTime'), r.difficulty].filter(Boolean).join(' · '); };

/** Името е под снимката: чинията не се закрива. */
export const Card = memo(function Card({ r, width, ratio = 4 / 3, big }: { r: Summary; width: number; ratio?: number; big?: boolean }) {
  const { c } = useUi(); const meta = useMeta();
  return (
    <Pressable testID={`card-${r.id}`} accessibilityRole="link" accessibilityLabel={`${r.title}. ${meta(r)}`} onPress={() => openRecipe(r.id)} style={({ pressed }) => [{ width, gap: 8 }, pressed && { opacity: 0.7 }]}>
      <Photo path={r.image?.[0]} style={{ width, height: width / ratio, borderRadius: radius }} decorative />
      <View style={{ gap: 2 }}><Txt v={big ? 'h1' : 'body'}>{r.title}</Txt><Txt v="small" color={c.muted}>{meta(r)}</Txt>{big ? <Txt v="small" color={c.muted} style={{ marginTop: 4 }}>{r.description}</Txt> : null}</View>
    </Pressable>
  );
});
export const Row = memo(function Row({ r, right, note }: { r: Summary; right?: ReactNode; note?: ReactNode }) {
  const { c } = useUi(); const meta = useMeta();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line }}>
      <Pressable testID={`row-${r.id}`} accessibilityRole="link" accessibilityLabel={`${r.title}. ${meta(r)}`} onPress={() => openRecipe(r.id)} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', gap: 12, paddingVertical: 12, paddingHorizontal: space.m, alignItems: 'center' }, pressed && { opacity: 0.7 }]}>
        <Photo path={r.image?.[0]} style={{ width: 92, height: 76, borderRadius: radius }} decorative tiny />
        <View style={{ flex: 1, gap: 2 }}><Txt>{r.title}</Txt><Txt v="small" color={c.muted}>{meta(r)}</Txt>{note}</View>
      </Pressable>{right}
    </View>
  );
});
export function Shelf({ title, items, action, wide }: { title: string; items: Summary[]; action?: ReactNode; wide?: boolean }) {
  const { width } = useWindowDimensions();
  if (!items.length) return null;
  const w = Math.min(wide ? 320 : 220, width * (wide ? 0.78 : 0.56));
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m }}><Txt v="h2" style={{ flex: 1 }}>{title}</Txt>{action}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: space.m }}>{items.map((r) => <Card key={r.id} r={r} width={w} />)}</ScrollView>
    </View>
  );
}
