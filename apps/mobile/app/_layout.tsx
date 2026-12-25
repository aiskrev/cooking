import { Image } from 'expo-image';
import { Stack, usePathname, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Vibration, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fetchMissing, loadBundled, sync } from '../src/data/catalog';
import { mark } from '../src/data/config';
import { migrate, onFull, touch } from '../src/data/db';
import { getSession } from '../src/data/library';
import { initOffline, tidyOffline } from '../src/data/offline';
import { announce, initNotifications, reconcile, settleTimers } from '../src/data/timers';
import { Btn, snack, SnackHost, Txt } from '../src/ui/kit';
import { UiProvider, useUi } from '../src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
migrate();
initOffline();
// Временният кеш за снимки: на Android системата го държи до 250 MB, на iOS границата се задава тук.
if (Platform.OS === 'ios') Image.configureCache({ maxDiskSize: 250e6 });

const refresh = () => { sync().then(async (s) => { if (s.state === 'ok') { tidyOffline(); await fetchMissing(); } }).catch(() => {}); };

export default function Root() {
  const [ready, setReady] = useState<'wait' | 'ok' | 'error'>('wait');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    loadBundled().then(() => setReady('ok'), () => setReady('error')).finally(() => SplashScreen.hideAsync().catch(() => {}));
  }, [tries]);
  useEffect(() => {
    if (ready !== 'ok') return;
    initNotifications().then(reconcile).catch(() => {});
    refresh();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { touch('timers'); reconcile().catch(() => {}); refresh(); } });
    return () => sub.remove();
  }, [ready]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><UiProvider>
      {ready === 'ok' ? <Shell /> : ready === 'error' ? <Broken retry={() => { setReady('wait'); setTries((n) => n + 1); }} /> : null}
    </UiProvider></SafeAreaProvider></GestureHandlerRootView>
  );
}
function Broken({ retry }: { retry: () => void }) {
  const { c, dark, t } = useUi();
  return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: c.bg }}><StatusBar style={dark ? 'light' : 'dark'} /><Txt>{t('common.error')}</Txt><Btn label={t('offline.retry')} onPress={retry} /></View>;
}
function Shell() {
  const { c, dark, t, reduceMotion } = useUi();
  const path = usePathname();
  useEffect(() => onFull(() => snack(t('offline.space'))), [t]);
  // първият екран със съдържание вече е изчертан
  useEffect(() => { requestAnimationFrame(() => mark('екранът е готов')); }, []);
  useEffect(() => { SystemUI.setBackgroundColorAsync(c.bg).catch(() => {}); }, [c.bg]);
  // Общ часовник: изтеклите таймери се обявяват веднъж, на който и екран да е човекът.
  useEffect(() => {
    const i = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      for (const f of settleTimers()) announce(f).then((show) => { if (show) { Vibration.vibrate([0, 400, 200, 400]); snack(`${t('timer.done')}: ${f.label}`); } }).catch(() => {});
    }, 1000);
    return () => clearInterval(i);
  }, [t]);
  // Докоснато известие води при започнатото готвене, а ако то е приключено – при рецептата.
  const at = useRef(path);
  useEffect(() => { at.current = path; }, [path]);
  useEffect(() => {
    const open = (r: Notifications.NotificationResponse | null) => {
      const id = r?.notification.request.content.data?.recipe;
      if (r) Notifications.clearLastNotificationResponse();
      if (typeof id !== 'string' || at.current.startsWith(`/cook/${id}`)) return;
      if (getSession(id)) router.push({ pathname: '/cook/[id]', params: { id, resume: '1' } }); else router.push({ pathname: '/recipe/[id]', params: { id } });
    };
    // Ако системата е затворила приложението, докосването идва преди екрана и се чете оттук.
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: reduceMotion ? 'none' : 'default', animationDuration: 220 }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="cook/[id]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="gallery/[id]" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
      </Stack>
      <SnackHost />
    </View>
  );
}
