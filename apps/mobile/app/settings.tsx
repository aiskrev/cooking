import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { catalog, fetchMissing, sync, syncState } from '../src/data/catalog';
import { SITE } from '../src/data/config';
import { getMeta, useLive } from '../src/data/db';
import { clearHistory, clearPersonal } from '../src/data/library';
import { forget, useProfile } from '../src/data/profile';
import { tidyOffline, usedBytes } from '../src/data/offline';
import { setSettings, useSettings } from '../src/data/settings';
import { clearTimers } from '../src/data/timers';
import { statusText } from '../src/features/profile-status';
import { Bar, Btn, Chip, IconBtn, snack, Txt, useSides } from '../src/ui/kit';
import { megabytes } from '../src/ui/strings';
import { goBack, openOnSite } from '../src/ui/navigate';
import { space, useUi } from '../src/ui/theme';

export default function SettingsScreen() {
  const { c, t, locale } = useUi();
  const s = useSettings();
  const [busy, setBusy] = useState(false);
  const state = useLive(['sync'], syncState);
  const sides = useSides(space.m);
  const p = useProfile(), synced = !!p.account?.ok && p.account.on.includes('diary');
  const used = useLive(['offline'], usedBytes);
  const info = useLive(['catalog'], () => ({ n: catalog(locale).list.length, date: new Date(getMeta('generatedAt') ?? 0) }), [locale]);
  const date = `${String(info.date.getDate()).padStart(2, '0')}.${String(info.date.getMonth() + 1).padStart(2, '0')}.${info.date.getFullYear()}`;
  const refresh = async () => { setBusy(true); try { const r = await sync(true); if (r.state === 'ok') { tidyOffline(); await fetchMissing(); } } catch { snack(t('common.error')); } finally { setBusy(false); } };
  const ask = (title: string, text: string, run: () => void) => Alert.alert(title, text, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('settings.delete'), style: 'destructive', onPress: run }]);
  const group = (title: string, body: ReactNode) => <View style={{ gap: 10 }}><Txt v="h2">{title}</Txt>{body}</View>;
  const toggle = (label: string, value: boolean, set: (v: boolean) => void, id: string) => <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: 6, gap: 12 }}><Txt style={{ flex: 1 }}>{label}</Txt><Switch testID={id} accessibilityLabel={label} value={value} onValueChange={set} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} /></View>;
  const chips = (list: { v: string; label: string }[], on: string, set: (v: never) => void) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((x) => <Chip key={x.v} label={x.label} on={x.v === on} onPress={() => set(x.v as never)} />)}</View>;
  return (
    <View style={{ flex: 1 }}>
      <Bar title={t('settings.title')} left={<IconBtn icon="back" label={t('common.back')} onPress={goBack} testID="back" />} />
      <ScrollView testID="settings-screen" contentContainerStyle={{ ...sides, paddingTop: space.m, gap: space.l, paddingBottom: 48 }}>
        {group(t('settings.language'), chips([{ v: 'bg', label: 'Български' }, { v: 'en', label: 'English' }], s.locale, (v) => setSettings({ locale: v })))}
        {group(t('settings.theme'), chips((['system', 'light', 'dark'] as const).map((v) => ({ v, label: t(`settings.theme.${v}`) })), s.theme, (v) => setSettings({ theme: v })))}
        <View>{toggle(t('settings.awake'), s.keepAwake, (v) => setSettings({ keepAwake: v }), 'keep-awake')}{toggle(t('settings.wifi'), s.wifiOnly, (v) => setSettings({ wifiOnly: v }), 'wifi-only')}</View>
        {group(t('profile.title'), <><Txt testID="profile-short" v="small" color={c.muted}>{statusText(t, p)}</Txt><Btn testID="profile" label={t(p.account ? 'profile.manage' : 'profile.login')} onPress={() => router.push('/profile')} /></>)}
        {group(t('settings.catalog'), <><Txt testID="catalog-info" v="small" color={c.muted}>{t('settings.count', { n: info.n, date })}</Txt><Txt testID="sync-state" v="small" accessibilityLiveRegion="polite">{t(`sync.${state.state}`)}</Txt><Btn testID="refresh" busy={busy} label={t('settings.refresh')} onPress={refresh} disabled={busy} /></>)}
        {group(t('settings.storage'), <><Txt testID="used" v="small" color={c.muted}>{t('settings.used', { size: megabytes(locale, used) })}</Txt><Btn testID="clear-cache" label={t('settings.clearCache')} onPress={async () => { await Image.clearMemoryCache(); await Image.clearDiskCache(); snack(t('settings.cacheCleared')); }} /></>)}
        {group(t('settings.privacy'), <><Txt v="small" color={c.muted}>{t('settings.privacyText')}</Txt>
          <Btn testID="privacy-policy" kind="plain" label={t('settings.policy')} onPress={() => openOnSite(SITE + (locale === 'bg' ? '/bg/poveritelnost/' : '/en/privacy/')).catch(() => snack(t('common.error')))} />
          <Btn testID="clear-history" label={t('settings.clearHistory')} onPress={() => ask(t('settings.clearHistory'), t(synced ? 'settings.clearHistorySynced' : 'settings.clearHistoryAsk'), clearHistory)} />
          <Btn testID="clear-all" kind="plain" label={t('settings.clearAll')} onPress={() => ask(t('settings.clearAll'), t('settings.clearAllAsk') + (p.account ? ` ${t('settings.clearAllSynced')}` : ''), () => { clearPersonal(); forget().catch(() => {}); clearTimers().catch(() => {}); })} /></>)}
        <Txt v="small" color={c.muted}>{t('settings.version', { v: `${Constants.expoConfig?.version ?? ''} (${Constants.expoConfig?.android?.versionCode ?? ''})` })}</Txt>
      </ScrollView>
    </View>
  );
}
