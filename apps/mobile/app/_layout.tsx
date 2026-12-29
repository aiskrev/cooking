import { Image } from 'expo-image';
import { type ErrorBoundaryProps, Stack, usePathname, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Vibration, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fetchMissing, loadBundled, sync } from '../src/data/catalog';
import { mark, timed } from '../src/data/config';
import { migrate, onFull, touch } from '../src/data/db';
import { getSession } from '../src/data/library';
import { rest, wake, watch } from '../src/data/profile';
import { initOffline, tidyOffline } from '../src/data/offline';
import { announce, initNotifications, reconcile, settleTimers } from '../src/data/timers';
import { Btn, snack, SnackHost, Txt } from '../src/ui/kit';
import { UiProvider, useUi } from '../src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Базата и папката със снимки. При грешка (повреден файл, пълен диск) се вижда обяснение с нов опит, а данните остават на място.
let booted = false;
function boot(): void {
  if (booted) return;
  migrate();
  initOffline();
  // Временният кеш за снимки: на Android системата го държи до 250 MB, на iOS границата се задава тук.
  if (Platform.OS === 'ios') Image.configureCache({ maxDiskSize: 250e6 });
  booted = true;
}
mark('кодът е зареден');
try { timed('базата е отворена', boot); } catch { /* повтаря се в Root и там се показва */ }
const hideSplash = () => { SplashScreen.hideAsync().catch(() => {}); };

const refresh = () => { sync().then(async (s) => { if (s.state === 'ok') { tidyOffline(); await fetchMissing(); } }).catch(() => {}); };

export default function Root() {
  const [ready, setReady] = useState<'wait' | 'slow' | 'ok' | 'error'>('wait');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    // Началният знак не остава завинаги: ако подготовката се проточи, се вижда какво става.
    const slow = setTimeout(() => { setReady((r) => (r === 'wait' ? 'slow' : r)); hideSplash(); }, 10_000);
    (async () => { boot(); touch('settings'); await loadBundled(); })().then(() => setReady('ok'), () => setReady('error')).finally(() => { clearTimeout(slow); hideSplash(); });
    return () => clearTimeout(slow);
  }, [tries]);
  useEffect(() => {
    if (ready !== 'ok') return;
    initNotifications().then(reconcile).catch(() => {});
    // Проверката за нови рецепти изчаква първия екран: тя чете целия каталог и на двата езика.
    const first = setTimeout(() => { refresh(); wake(true); }, 2500), unwatch = watch();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { touch('timers'); reconcile().catch(() => {}); refresh(); wake(); } else if (s === 'background') rest(); });
    return () => { clearTimeout(first); unwatch(); sub.remove(); };
  }, [ready]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><UiProvider>
      {ready === 'ok' ? <Shell /> : ready === 'error' ? <Broken retry={() => { setReady('wait'); setTries((n) => n + 1); }} /> : ready === 'slow' ? <Message text="start.wait" /> : null}
    </UiProvider></SafeAreaProvider></GestureHandlerRootView>
  );
}
/** Грешка при изчертаване, където и да е: обяснение с нов опит вместо празен екран. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(hideSplash, []);
  return <SafeAreaProvider><UiProvider><Broken retry={() => { void retry(); }} /></UiProvider></SafeAreaProvider>;
}
const Broken = ({ retry }: { retry: () => void }) => <Message text="start.error" retry={retry} />;
function Message({ text, retry }: { text: 'start.error' | 'start.wait'; retry?: () => void }) {
  const { c, dark, t } = useUi();
  return <View testID={text} style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: c.bg }}><StatusBar style={dark ? 'light' : 'dark'} /><Txt>{t(text)}</Txt>{retry ? <Btn testID="start-retry" label={t('offline.retry')} onPress={retry} /> : null}</View>;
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
