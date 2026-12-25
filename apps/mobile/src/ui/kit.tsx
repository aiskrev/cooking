import { Image } from 'expo-image';
import { memo, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { imageSource, pick } from '../data/offline';
import { useLive } from '../data/db';
import { radius, space, useUi } from './theme';

// ---------- Текст ----------
const SIZES = { display: [30, 36], h1: [26, 32], h2: [21, 27], body: [17, 25], small: [14.5, 20], cook: [22, 32] } as const;
export function Txt({ v = 'body', color, style, ...p }: TextProps & { v?: keyof typeof SIZES; color?: string; style?: StyleProp<TextStyle> }) {
  const { c } = useUi();
  const [fontSize, lineHeight] = SIZES[v];
  return <Text accessibilityRole={v === 'h1' || v === 'h2' || v === 'display' ? 'header' : undefined} {...p} style={[{ fontSize, lineHeight, color: color ?? c.text }, style]} />;
}

// ---------- Икони ----------
const ICONS = {
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z', list: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',
  pot: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6V4M15 6V4', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7',
  down: 'M12 4v11M8 11l4 4 4-4M5 20h14', check: 'M5 12l5 5L20 7', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', edit: 'M4 20l1-4L16 5l3 3L8 19z', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2',
  timer: 'M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10v4l2 2M9 3h6', filter: 'M4 6h16M7 12h10M10 18h4', folder: 'M4 6h6l2 2h8v11H4z', book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z',
} as const;
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, size = 24, color, fill }: { name: IconName; size?: number; color: string; fill?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={fill ? color : 'none'} /></Svg>
);

// ---------- Бутони (поне 48 dp) ----------
type Kind = 'primary' | 'secondary' | 'plain';
export function Btn({ label, icon, kind = 'secondary', busy, style, big, ...p }: Omit<PressableProps, 'children' | 'style'> & { label: string; icon?: IconName; kind?: Kind; busy?: boolean; big?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useUi();
  const fg = kind === 'primary' ? c.onAccent : kind === 'plain' ? c.accent : c.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!p.disabled, busy: !!busy }} {...p}
      style={({ pressed }) => [st.btn, big && { minHeight: 60 }, kind === 'primary' && { backgroundColor: c.accent }, kind === 'secondary' && { borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }, (pressed || p.disabled) && { opacity: 0.6 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Txt v={big ? 'body' : 'small'} color={fg} style={{ flexShrink: 1, textAlign: 'center' }}>{label}</Txt>
    </Pressable>
  );
}
export function IconBtn({ icon, label, onPress, active, color, fill, testID }: { icon: IconName; label: string; onPress: () => void; active?: boolean; color?: string; fill?: boolean; testID?: string }) {
  const { c } = useUi();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={active === undefined ? undefined : { selected: active }} onPress={onPress} style={({ pressed }) => [st.icon, pressed && { opacity: 0.5 }]}>
      <Icon name={icon} color={color ?? (active ? c.accent : c.text)} fill={fill ?? active} />
    </Pressable>
  );
}
export function Chip({ label, on, onPress, remove }: { label: string; on?: boolean; onPress: () => void; remove?: boolean }) {
  const { c } = useUi();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress} style={[st.chip, { borderColor: on ? c.accent : c.line, backgroundColor: on ? c.soft : c.surface }]}>
      {on && !remove ? <Icon name="check" size={16} color={c.accent} /> : null}
      <Txt v="small" color={on ? c.accent : c.text}>{label}</Txt>
      {remove ? <Icon name="close" size={16} color={c.muted} /> : null}
    </Pressable>
  );
}

// ---------- Снимка: от устройството, ако я има; иначе от сайта. Липсата се казва с текст. ----------
export const Photo = memo(function Photo({ src, path, width = 480, alt, style, fit = 'cover', decorative, tiny }: { src?: readonly (readonly [number, string])[]; path?: string; width?: number; alt?: string; style?: StyleProp<ViewStyle>; fit?: 'cover' | 'contain'; decorative?: boolean; tiny?: boolean }) {
  const { c, t, reduceMotion } = useUi();
  const url = useLive(['offline'], () => (src ? pick(src, width) : path), [src, path, width]);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  return (
    <View style={[{ backgroundColor: c.surface2, overflow: 'hidden' }, style]} accessible={!decorative} accessibilityRole={decorative ? undefined : 'image'} accessibilityLabel={decorative ? undefined : alt} importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'} accessibilityElementsHidden={decorative}>
      {url && !failed ? <Image source={imageSource(url)} style={StyleSheet.absoluteFill} contentFit={fit} cachePolicy="disk" transition={reduceMotion ? 0 : 180} recyclingKey={url} onError={() => setFailed(true)} /> : null}
      {failed ? <View style={st.center}>{tiny ? <Icon name="photo" color={c.muted} size={26} /> : <Txt v="small" color={c.muted} style={{ textAlign: 'center' }}>{t('photo.unavailable')}</Txt>}</View> : null}
    </View>
  );
});

// ---------- Обвивки ----------
export function Bar({ title, left, right }: { title?: string; left?: ReactNode; right?: ReactNode }) {
  const { c } = useUi();
  const { top, left: l, right: r } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top, paddingLeft: l, paddingRight: r, backgroundColor: c.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
      <View style={st.bar}>{left}<Txt v="body" numberOfLines={1} style={{ flex: 1, paddingHorizontal: 8 }} accessibilityRole="header">{title ?? ''}</Txt>{right}</View>
    </View>
  );
}
/** Отваря следващ прозорец след затваряне на предишния: iOS пропуска втория, ако първият още се затваря. */
export const afterSheet = (open: () => void) => { setTimeout(open, Platform.OS === 'ios' ? 450 : 0); };
/** Превъртащ се екран, в който стои прозорец с поле, има keyboardShouldPersistTaps: иначе първото докосване само прибира клавиатурата.
 * Екран с поле за писане вика Keyboard.dismiss(), преди да отвори прозорец: иначе Android връща клавиатурата след затварянето му.
 * top: за прозорци с поле за писане – горе клавиатурата не ги закрива на никоя платформа. */
/** Отстъп встрани от изреза на камерата при хоризонтален телефон. */
export function useSides(extra = 0) { const { left, right } = useSafeAreaInsets(); return { paddingLeft: left + extra, paddingRight: right + extra }; }
export function Sheet({ open, onClose, title, children, footer, top }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; top?: boolean }) {
  const { c, t, reduceMotion } = useUi();
  const inset = useSafeAreaInsets();
  const shape = top ? { paddingTop: inset.top, borderBottomLeftRadius: 14, borderBottomRightRadius: 14 } : { paddingBottom: inset.bottom, borderTopLeftRadius: 14, borderTopRightRadius: 14 };
  const back = <Pressable style={{ flex: 1, backgroundColor: 'rgba(14,10,8,0.5)' }} onPress={onClose} accessibilityLabel={t('cook.close')} accessibilityRole="button" />;
  return (
    <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType={reduceMotion ? 'none' : top ? 'fade' : 'slide'} onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      {top ? null : back}
      <View accessibilityViewIsModal style={[{ backgroundColor: c.bg, maxHeight: '85%', paddingLeft: inset.left, paddingRight: inset.right }, shape]}>
        <View style={[st.bar, { paddingLeft: space.m }]}><Txt v="h2" style={{ flex: 1 }}>{title}</Txt><IconBtn icon="close" label={t('cook.close')} onPress={onClose} testID="sheet-close" /></View>
        <ScrollView contentContainerStyle={{ padding: space.m, paddingTop: 4, gap: space.m }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        {footer ? <View style={{ padding: 12, borderTopWidth: 1, borderColor: c.line, gap: 8 }}>{footer}</View> : null}
      </View>
      {top ? back : null}
    </Modal>
  );
}
export const Empty = ({ text, children }: { text: string; children?: ReactNode }) => { const { c } = useUi(); return <View style={{ padding: space.l, gap: space.m, alignItems: 'center' }}><Txt color={c.muted} style={{ textAlign: 'center' }}>{text}</Txt>{children}</View>; };
export const Notice = ({ title, text, children }: { title?: string; text: string; children?: ReactNode }) => { const { c } = useUi(); return <View style={{ backgroundColor: c.surface2, borderRadius: radius, padding: space.m, gap: 4 }}>{title ? <Txt v="small" color={c.copper}>{title}</Txt> : null}<Txt v="small">{text}</Txt>{children}</View>; };

// ---------- Кратко съобщение, по желание с отмяна ----------
interface Snack { text: string; action?: { label: string; run: () => void }; id: number }
let current: Snack | null = null; let timer: ReturnType<typeof setTimeout> | undefined; const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function snack(text: string, action?: Snack['action']): void { current = { text, action, id: Date.now() }; clearTimeout(timer); timer = setTimeout(() => { current = null; emit(); }, action ? 12000 : 4000); emit(); }
export function SnackHost() {
  const { c } = useUi();
  const { bottom } = useSafeAreaInsets();
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => current);
  if (!s) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: bottom + 76 }}>
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.text, borderRadius: radius, flexDirection: 'row', alignItems: 'center', paddingLeft: space.m, minHeight: 52 }}>
        <Txt v="small" color={c.bg} style={{ flex: 1, paddingVertical: 12 }}>{s.text}</Txt>
        {s.action ? <Pressable accessibilityRole="button" accessibilityLabel={s.action.label} onPress={() => { s.action!.run(); current = null; emit(); }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: space.m }}><Txt v="small" color={c.bg} style={{ textDecorationLine: 'underline' }}>{s.action.label}</Txt></Pressable> : <View style={{ width: space.m }} />}
      </View>
    </View>
  );
}
const st = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: radius, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 12 },
  chip: { minHeight: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }, bar: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 4 },
});
