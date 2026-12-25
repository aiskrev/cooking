import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock, remaining, type Timer } from '../core/timers';
import { useLatestSession } from '../data/library';
import { useTimers } from '../data/timers';
import { Icon, Sheet, Txt } from '../ui/kit';
import { space, useUi } from '../ui/theme';
import { TimerList, useNow } from './timers';

/** Над долната навигация: таймерите (и след приключено готвене) и „Продължи от стъпка N“. */
export function ResumeBar() {
  const { c, t } = useUi();
  const { left, right } = useSafeAreaInsets();
  // Хоризонтално двете ленти са една до друга: една под друга биха оставили твърде малко място за рецептите.
  const side = useWindowDimensions().height < 480;
  const s = useLatestSession();
  const timers = useTimers();
  const focused = useIsFocused();
  const [open, setOpen] = useState(false);
  // без таймери или на друг екран прозорецът е затворен и не изскача сам при следващия таймер
  useEffect(() => { if (!timers.length || !focused) setOpen(false); }, [timers.length, focused]);
  const row = { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: space.m + left, paddingRight: space.m + right, minHeight: 56 } as const;
  const text = s ? t('cook.resumeStep', { n: s.step + 1 }) : '';
  return (
    <>
      <View style={{ flexDirection: side ? 'row' : 'column' }}>
      {timers.length && focused ? <Pressable testID="timers-bar" accessibilityRole="button" accessibilityLabel={`${t('timer.list')}: ${timers.length}`} onPress={() => setOpen(true)} style={[row, side && { flex: 1 }, side && s && { paddingRight: 12 }, { backgroundColor: c.surface2, borderTopWidth: 1, borderColor: c.line }]}><Nearest list={timers} /></Pressable> : null}
      {s ? (
        <Pressable testID="resume" accessibilityRole="button" accessibilityLabel={`${text}. ${s.detail.title}`} onPress={() => router.push({ pathname: '/cook/[id]', params: { id: s.recipeId, resume: '1' } })} style={[row, side && { flex: 1 }, side && timers.length > 0 && { paddingLeft: space.m }, { backgroundColor: c.accent }]}>
          <Icon name="pot" color={c.onAccent} />
          <View style={{ flex: 1 }}><Txt v="small" color={c.onAccent}>{text}</Txt><Txt v="small" color={c.onAccent} numberOfLines={1}>{s.detail.title}</Txt></View>
          <Icon name="next" color={c.onAccent} size={20} />
        </Pressable>
      ) : null}
      </View>
      <Sheet open={open && timers.length > 0} onClose={() => setOpen(false)} title={t('timer.list')}><TimerList /></Sheet>
    </>
  );
}
/** Първо изтеклият, после този, на който остава най-малко. */
function Nearest({ list }: { list: Timer[] }) {
  const { c, t } = useUi();
  const now = useNow(list.some((x) => x.state === 'running'));
  const x = [...list].sort((a, b) => remaining(a, now) - remaining(b, now))[0];
  return (
    <>
      <Icon name="timer" color={c.accent} />
      <Txt v="small" color={c.accent} style={{ fontVariant: ['tabular-nums'] }}>{x.state === 'done' ? t('timer.done') : clock(remaining(x, now))}</Txt>
      <Txt v="small" color={c.muted} numberOfLines={1} style={{ flex: 1 }}>{x.label}</Txt>
      {list.length > 1 ? <Txt v="small" color={c.muted}>+{list.length - 1}</Txt> : null}
    </>
  );
}
