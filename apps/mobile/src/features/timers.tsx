import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { clock, remaining, type Timer } from '../core/timers';
import { askExactAlarm, askPermission, exactAlarm, pauseTimer, permission, reconcile, removeTimer, resetTimer, resumeTimer, startTimer, useTimers } from '../data/timers';
import { Btn, IconBtn, Notice, Sheet, snack, Txt } from '../ui/kit';
import { radius, space, useUi } from '../ui/theme';

/** Екранът се опреснява на секунда, но остатъкът винаги идва от крайния момент. */
export function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!on) return; setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i); }, [on]);
  return now;
}
export function TimerList() {
  const { c, t } = useUi();
  const timers = useTimers();
  const now = useNow(timers.some((x) => x.state === 'running'));
  const running = timers.some((x) => x.state === 'running');
  const [late, setLate] = useState(false), [off, setOff] = useState<'ask' | 'denied' | null>(null);
  // timers се опреснява и при връщане в приложението, затова промяна в системните настройки се вижда веднага
  useEffect(() => { if (running) Promise.all([permission(), exactAlarm()]).then(([n, e]) => { setLate(n === 'granted' && e === 'ask'); setOff(n === 'granted' ? null : n); }).catch(() => {}); }, [running, timers]);
  if (!timers.length) return null;
  const row = (x: Timer) => (
    <View key={x.id} testID={`timer-${x.state}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: x.state === 'done' ? c.soft : c.surface2, borderRadius: radius, paddingLeft: 14, minHeight: 60 }}>
      <View style={{ flex: 1, paddingVertical: 6 }}>
        <Txt v="h2" style={{ fontVariant: ['tabular-nums'] }} color={x.state === 'done' ? c.accent : c.text} accessibilityLiveRegion={x.state === 'done' ? 'assertive' : 'none'}>{x.state === 'done' ? t('timer.done') : clock(remaining(x, now))}</Txt>
        <Txt v="small" color={c.muted} numberOfLines={2}>{x.label}</Txt>
      </View>
      {x.state === 'running' ? <Btn kind="plain" label={t('timer.pause')} testID="timer-pause" onPress={() => pauseTimer(x.id)} /> : x.state === 'paused' ? <Btn kind="plain" label={t('timer.resume')} testID="timer-resume" onPress={() => resumeTimer(x.id)} /> : null}
      <IconBtn icon="timer" label={`${t('timer.reset')}: ${x.label}`} onPress={() => resetTimer(x.id)} testID="timer-reset" />
      <IconBtn icon="close" label={`${t('timer.cancel')}: ${x.label}`} onPress={() => removeTimer(x.id)} testID="timer-remove" />
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      {timers.map(row)}
      {running && off ? <View testID="timer-off" style={{ alignItems: 'flex-start' }}><Txt v="small" color={c.muted}>{t('timer.denied')}</Txt><Btn testID="timer-turn-on" kind="plain" label={t(off === 'ask' ? 'timer.allow' : 'timer.openSettings')} onPress={() => { (off === 'ask' ? askPermission().then((ok) => { setOff(ok ? null : 'denied'); return reconcile(); }) : Linking.openSettings()).catch(() => snack(t('common.error'))); }} /></View> : null}
      {running && late ? <View style={{ alignItems: 'flex-start' }}><Txt v="small" color={c.muted}>{t('timer.late')}</Txt><Btn testID="timer-exact" kind="plain" label={t('timer.exact')} onPress={() => { askExactAlarm().then((ok) => { if (ok) { setLate(false); snack(t('timer.exactOn')); } }).catch(() => snack(t('common.error'))); }} /></View> : null}
    </View>
  );
}
/** Първият таймер пита за известия с обяснение; при отказ таймерът пак тръгва и до следващото отваряне не се пита отново. */
let declined = false;
export function useStartTimer() {
  const { t } = useUi();
  const [pending, setPending] = useState<Parameters<typeof startTimer>[0] | null>(null);
  const go = async (p: Parameters<typeof startTimer>[0]) => {
    const state = await permission().catch(() => 'denied' as const);
    if (state === 'ask' && !declined) return setPending(p);
    await startTimer(p);
  };
  const answer = async (allow: boolean) => { const p = pending; setPending(null); if (!p) return; if (allow) await askPermission().catch(() => false); else declined = true; await startTimer(p); };
  const sheet = (
    <Sheet open={!!pending} onClose={() => answer(false)} title={t('timer.why')}>
      <Notice text={t('timer.whyText')} />
      <Btn testID="timer-allow" kind="primary" label={t('timer.allow')} onPress={() => answer(true)} />
      <Btn testID="timer-skip" label={t('timer.skip')} onPress={() => answer(false)} style={{ marginBottom: space.s }} />
    </Sheet>
  );
  return { start: go, sheet };
}
