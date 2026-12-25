import { getLocales } from 'expo-localization';
import { getMeta, setMeta, touch, useLive } from './db';
import type { Locale } from '../core/contract';

export interface Settings { locale: Locale; theme: 'system' | 'light' | 'dark'; wifiOnly: boolean; keepAwake: boolean }
const fallback = (): Settings => ({ locale: getLocales()[0]?.languageCode === 'bg' ? 'bg' : 'en', theme: 'system', wifiOnly: true, keepAwake: true });
export const getSettings = (): Settings => { try { return { ...fallback(), ...JSON.parse(getMeta('settings') ?? '{}') }; } catch { return fallback(); } };
export const setSettings = (p: Partial<Settings>) => { setMeta('settings', JSON.stringify({ ...getSettings(), ...p })); touch('settings'); };
export const useSettings = (): Settings => useLive(['settings'], getSettings);
