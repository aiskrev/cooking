import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { runOnJS } from 'react-native-worklets';
import type { Locale } from '../../src/core/contract';
import { Ingredients, Servings } from '../../src/features/ingredients';
import { NameSheet } from '../../src/features/name-sheet';
import { TimerList, useStartTimer } from '../../src/features/timers';
import { useDetail } from '../../src/features/use-detail';
import { cachedDetail, summary } from '../../src/data/catalog';
import { endSession, markCooked, saveSession, useSession, type Session } from '../../src/data/library';
import { useSettings } from '../../src/data/settings';
import { setCooking } from '../../src/data/profile';
import { clearTimers, useTimers } from '../../src/data/timers';
import { afterSheet, Btn, Empty, IconBtn, Notice, Photo, Sheet, Txt, useSides } from '../../src/ui/kit';
import { minutes } from '../../src/ui/strings';
import { goBack } from '../../src/ui/navigate';
import { radius, space, useUi } from '../../src/ui/theme';

const leave = goBack;

export default function CookScreen() {
  const { c, t, locale: ui } = useUi();
  const p = useLocalSearchParams<{ id: string; servings?: string; lang?: string; resume?: string }>();
  const saved = useSession(p.id);
  const locale: Locale = p.lang === 'bg' || p.lang === 'en' ? p.lang : ui;
  const d = useDetail(locale, p.id);
  const [go, setGo] = useState(p.resume === '1' && !!saved);
  const begin = () => {
    if (d.state !== 'ok') return;
    saveSession({ recipeId: p.id, locale, sha: summary(locale, p.id)?.detail.sha256 ?? '', servings: Number(p.servings) || d.detail.servings, step: 0, ticked: [], done: [], detail: d.detail, startedAt: Date.now() });
    setGo(true);
  };
  useEffect(() => { if (!saved && d.state === 'ok' && !go) begin(); }, [saved, d.state]); // eslint-disable-line react-hooks/exhaustive-deps
  const sides = useSides(space.l);
  const page = { flex: 1, backgroundColor: c.bg } as const;
  if (saved && !go) {
    return (
      <ScrollView style={page} contentContainerStyle={{ ...sides, flexGrow: 1, justifyContent: 'center', paddingVertical: space.l, gap: space.m }}>
        <Txt v="h1">{saved.detail.title}</Txt><Txt>{t('cook.resumeAsk', { n: saved.step + 1 })}</Txt>
        <Btn testID="cook-resume" big kind="primary" label={t('cook.resume')} onPress={() => setGo(true)} />
        <Btn testID="cook-restart" big label={t('cook.restart')} disabled={d.state !== 'ok'} onPress={begin} />
        <Btn kind="plain" label={t('cook.close')} onPress={leave} />
      </ScrollView>
    );
  }
  if (saved) return <View style={page}><Cook s={saved} /></View>;
  return <View style={[page, { justifyContent: 'center' }]}>{d.state === 'loading' || d.state === 'ok' ? <ActivityIndicator /> : <Empty text={t(d.state === 'error' ? 'recipe.noText' : 'recipe.gone')}><Btn label={t('common.back')} onPress={leave} /></Empty>}</View>;
}

function Cook({ s }: { s: Session }) {
  const { c, t, locale, reduceMotion } = useUi();
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const awake = useSettings().keepAwake;
  const [food, setFood] = useState(false); const [finish, setFinish] = useState(false); const [custom, setCustom] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const timer = useStartTimer();
  const d = s.detail; const step = d.steps[Math.min(s.step, d.steps.length - 1)]; const last = s.step >= d.steps.length - 1;
  const save = (x: Partial<Session>) => saveSession({ ...s, ...x });
  const move = (by: number) => { const n = s.step + by; if (n < 0) return; if (n >= d.steps.length) return setFinish(true); save({ step: n, done: by > 0 && !s.done.includes(s.step) ? [...s.done, s.step] : s.done }); scroll.current?.scrollTo({ y: 0, animated: false }); };

  // Пуснатият таймер се показва веднага: на по-нисък екран той е под текста и снимката и човек не би разбрал, че върви.
  const timers = useTimers().length, had = useRef(timers);
  useEffect(() => { const more = timers > had.current; had.current = timers; if (!more) return; const x = setTimeout(() => scroll.current?.scrollToEnd({ animated: !reduceMotion }), 400); return () => clearTimeout(x); }, [timers, reduceMotion]);

  useEffect(() => { setCooking(s.recipeId); return () => setCooking(null); }, [s.recipeId]);

  // Екранът стои буден само докато готвенето е отпред; във фонов режим и при излизане се освобождава.
  useEffect(() => {
    if (!awake) return;
    const set = (on: boolean) => { (on ? activateKeepAwakeAsync('cook') : deactivateKeepAwake('cook')).catch(() => {}); };
    set(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (x) => set(x === 'active'));
    return () => { sub.remove(); set(false); };
  }, [awake]);
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; }); return () => b.remove(); }, []);

  const swipe = Gesture.Pan().activeOffsetX([-40, 40]).failOffsetY([-24, 24]).onEnd((e) => { 'worklet'; if (Math.abs(e.translationX) > 70) runOnJS(move)(e.translationX < 0 ? 1 : -1); });
  const photo = step.photo === undefined ? undefined : d.photos[step.photo];
  const land = width > height;
  const now = summary(s.locale, s.recipeId);
  const otherSteps = locale !== s.locale ? cachedDetail(locale, s.recipeId)?.steps.length : undefined;
  const label = `${d.title}: ${t('recipe.step', { n: step.n })}${step.title ? `, ${step.title}` : ''}`;
  const end = (cooked: boolean) => { setFinish(false); if (cooked) markCooked(s.recipeId, s.servings); leave(); endSession(s.recipeId); clearTimers(s.recipeId).catch(() => {}); };
  const image = photo ? <Photo src={photo.src} width={1120} alt={photo.alt} style={land ? { flex: 1, borderRadius: radius, margin: 12 } : { width: '100%', aspectRatio: 4 / 3, maxHeight: height * 0.45 }} /> : null;
  return (
    <View testID="cook" style={{ flex: 1, paddingTop: inset.top, paddingLeft: inset.left, paddingRight: inset.right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconBtn testID="cook-close" icon="close" label={t('cook.close')} onPress={leave} />
        <View style={{ flex: 1 }}><Txt v="small" color={c.muted} numberOfLines={1}>{d.title}</Txt><Txt testID="cook-step" v="small" color={c.copper} accessibilityLiveRegion="polite">{t('cook.step', { n: step.n, m: d.steps.length })}</Txt></View>
        <Btn testID="cook-food" kind="plain" icon="list" label={t('cook.ingredients')} onPress={() => setFood(true)} />
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: d.steps.length, now: s.step + 1 }} style={{ height: 4, backgroundColor: c.surface2 }}><View style={{ height: 4, width: `${((s.step + 1) / d.steps.length) * 100}%`, backgroundColor: c.accent }} /></View>
      <GestureDetector gesture={swipe}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {land && photo ? image : null}
          <ScrollView keyboardShouldPersistTaps="handled" ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.l }}>
            {land ? null : image}
            <View style={{ padding: space.m, gap: space.m }}>
              {locale !== s.locale ? <Notice text={t(otherSteps !== undefined && otherSteps !== d.steps.length ? 'cook.langDiff' : 'cook.lang')} /> : now && now.detail.sha256 !== s.sha ? <Notice text={t('cook.newVersion')} /> : null}
              {step.title ? <Txt v="h1">{step.title}</Txt> : null}
              <Txt testID="cook-text" v="cook">{step.text}</Txt>
              {step.cue ? <Txt color={c.muted}>{t('recipe.cue')}: {step.cue}</Txt> : null}
              {step.avoid ? <Txt color={c.muted}>{t('recipe.avoid')}: {step.avoid}</Txt> : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {step.minutes ? <Btn testID="timer-start" icon="timer" label={t('timer.start', { t: minutes(t, step.minutes) })} onPress={() => timer.start({ label, minutes: step.minutes!, recipeId: s.recipeId, step: step.n })} /> : null}
                <Btn testID="timer-custom" icon="timer" kind="plain" label={t('timer.custom')} onPress={() => setCustom(true)} />
              </View>
              <TimerList />
            </View>
          </ScrollView>
        </View>
      </GestureDetector>
      <View style={[st.nav, { borderColor: c.line, backgroundColor: c.surface, paddingBottom: inset.bottom + 10 }]}>
        <Btn testID="cook-prev" big icon="back" label={t('cook.prev')} disabled={s.step === 0} onPress={() => move(-1)} style={{ flex: 1 }} />
        <Btn testID="cook-next" big kind="primary" icon={last ? 'check' : 'next'} label={t(last ? 'cook.finish' : 'cook.next')} onPress={() => move(1)} style={{ flex: 1.6 }} />
      </View>
      <Sheet open={food} onClose={() => setFood(false)} title={t('cook.ingredients')}><Servings detail={d} value={s.servings} onChange={(servings) => save({ servings })} /><Ingredients detail={d} servings={s.servings} ticked={s.ticked} onTick={(i) => save({ ticked: s.ticked.includes(i) ? s.ticked.filter((x) => x !== i) : [...s.ticked, i] })} /></Sheet>
      <Sheet open={finish} onClose={() => setFinish(false)} title={t('cook.finishAsk')}>
        <Btn testID="cooked-yes" big kind="primary" label={t('cook.cooked')} onPress={() => end(true)} /><Btn testID="cooked-no" big label={t('cook.notYet')} onPress={() => setFinish(false)} /><Btn testID="cooked-end" kind="plain" label={t('cook.endOnly')} onPress={() => end(false)} />
      </Sheet>
      <NameSheet open={custom} onClose={() => setCustom(false)} title={t('timer.custom')} label={t('timer.minutes')} numeric onSave={(v) => { const m = parseInt(v, 10); if (m > 0) afterSheet(() => timer.start({ label, minutes: Math.min(m, 1440), recipeId: s.recipeId, step: step.n })); }} />
      {timer.sheet}
    </View>
  );
}
const st = StyleSheet.create({ nav: { flexDirection: 'row', gap: 10, padding: 10, borderTopWidth: 1 } });
