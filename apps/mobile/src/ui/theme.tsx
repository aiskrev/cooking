// Цветовете на сайта (src/styles/global.css). Шрифтът е системният: четим и с кирилица, без пакетиран Arial.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import type { Locale } from '../core/contract';
import { useSettings } from '../data/settings';
import { tr, type Tr } from './strings';

const light = { bg: '#f6f1e7', surface: '#fbf8f1', surface2: '#ece4d5', text: '#231f1a', muted: '#5a5046', line: '#ddd2c0', accent: '#772e38', onAccent: '#fbf6ef', soft: '#f1e2dc', copper: '#85502a', success: '#2d6a3a', danger: '#9b1c1c' };
const dark: typeof light = { bg: '#171614', surface: '#24211e', surface2: '#2d2925', text: '#f7f1e7', muted: '#c9bdae', line: '#3a352f', accent: '#d9aa79', onAccent: '#1c1611', soft: '#3a2f24', copper: '#d9aa79', success: '#8fcf9b', danger: '#f19a9a' };
export type Colors = typeof light;
interface Ui { c: Colors; dark: boolean; t: Tr; locale: Locale; reduceMotion: boolean }
const Ctx = createContext<Ui | null>(null);
export function UiProvider({ children }: { children: ReactNode }) {
  const s = useSettings();
  const scheme = useColorScheme();
  const [reduceMotion, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  const isDark = s.theme === 'dark' || (s.theme === 'system' && scheme === 'dark');
  const value = useMemo<Ui>(() => ({ c: isDark ? dark : light, dark: isDark, t: tr(s.locale), locale: s.locale, reduceMotion }), [isDark, s.locale, reduceMotion]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useUi = (): Ui => useContext(Ctx)!;
export const space = { s: 8, m: 16, l: 24, xl: 36 };
export const radius = 4;
