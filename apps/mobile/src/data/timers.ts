// Таймери с локални известия. Известието е удобство: верният остатък винаги идва от крайния момент (src/core/timers.ts).
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import * as T from '../core/timers';
import { all, getMeta, newId, run, setMeta, touch, useLive } from './db';
import { getSettings } from './settings';
import { tr } from '../ui/strings';

const load = (): T.Timer[] => all<{ body: string }>('SELECT body FROM timer ORDER BY at').map((r) => JSON.parse(r.body));
const put = (t: T.Timer) => { run('INSERT INTO timer (id, body, at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body', t.id, JSON.stringify(t), Date.now()); touch('timers'); };
export const useTimers = () => useLive(['timers'], load);
const get = (id: string) => load().find((t) => t.id === id);

export async function initNotifications(): Promise<void> {
  // Докато приложението е отворено, за края съобщава самият екран – без второ известие отгоре.
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: AppState.currentState !== 'active', shouldShowList: AppState.currentState !== 'active', shouldPlaySound: true, shouldSetBadge: false }) });
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('timers', { name: tr(getSettings().locale)('timer.channel'), importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 400, 200, 400] });
}
export type Permission = 'granted' | 'denied' | 'ask';
export async function permission(): Promise<Permission> { const p = await Notifications.getPermissionsAsync(); return p.granted ? 'granted' : p.canAskAgain && getMeta('asked') !== '1' ? 'ask' : 'denied'; }
export async function askPermission(): Promise<boolean> { setMeta('asked', '1'); return (await Notifications.requestPermissionsAsync()).granted; }

/** Точна аларма (само Android 12+, по избор на човека): без нея системата може да забави известието с до 75 % от времето на таймера. */
export async function exactAlarm(): Promise<'granted' | 'ask' | 'none'> {
  if (Platform.OS !== 'android') return 'none';
  const p = await Notifications.getExactAlarmPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'none';
}
/** Отваря системната настройка; след връщане работещите таймери се записват наново по новото правило. */
export async function askExactAlarm(): Promise<boolean> { const { granted } = await Notifications.requestExactAlarmPermissionsAsync(); if (granted) await reconcile(); return granted; }

// Записването върви едно след друго: иначе връщане в приложението и нов таймер в същия миг биха записали по две известия.
let tail: Promise<unknown> = Promise.resolve();
const inTurn = <R>(f: () => Promise<R>): Promise<R> => { const r = tail.then(f, f); tail = r.catch(() => {}); return r; };
const cancel = async (notificationId?: string) => { if (notificationId) await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {}); };
const content = (t: T.Timer): Notifications.NotificationContentInput => ({ title: tr(getSettings().locale)('timer.done'), body: t.label, sound: true, data: { timer: t.id, recipe: t.recipeId ?? null } });

/** Записва известие за работещ таймер, който няма такова. Вика се само през inTurn. */
async function plan(id: string): Promise<void> {
  const t = get(id);
  if (!t || t.state !== 'running' || t.notificationId || (await permission()) !== 'granted') return;
  const notificationId = await Notifications.scheduleNotificationAsync({ content: content(t), trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t.endsAt!), channelId: 'timers' } }).catch(() => undefined);
  const now = get(id);
  // Спрян или поставен на пауза, докато известието се е записвало: известието не остава.
  if (!now || now.state !== 'running' || now.endsAt !== t.endsAt) return cancel(notificationId);
  if (notificationId) put({ ...now, notificationId });
}
/** Новото състояние се вижда веднага; старото известие се маха, а ново се записва само ако таймерът тече. */
async function change(next: T.Timer, old?: string): Promise<void> {
  put({ ...next, notificationId: undefined });
  await inTurn(async () => { await cancel(old); await plan(next.id); });
}
export async function startTimer(p: { label: string; minutes: number; recipeId?: string; step?: number }): Promise<string> {
  const id = newId();
  await change(T.start({ id, label: p.label, recipeId: p.recipeId, step: p.step, durationMs: Math.round(p.minutes * 60_000) }, Date.now()));
  return id;
}
export async function pauseTimer(id: string) { const t = get(id); if (t) await change(T.pause(t, Date.now()), t.notificationId); }
export async function resumeTimer(id: string) { const t = get(id); if (t) await change(T.resume(t, Date.now()), t.notificationId); }
export async function resetTimer(id: string) { const t = get(id); if (t) await change(T.reset(t, Date.now()), t.notificationId); }
export async function removeTimer(id: string) { const t = get(id); run('DELETE FROM timer WHERE id = ?', id); touch('timers'); await inTurn(() => cancel(t?.notificationId)); }
/** Без условие: всички; с рецепта: само изтеклите ѝ, когато готвенето приключи. Течащите остават. */
export async function clearTimers(doneOf?: string): Promise<void> { for (const t of load()) if (!doneOf || (t.recipeId === doneOf && t.state === 'done')) await removeTimer(t.id); }

// Известия на току-що изтекли таймери, които екранът още не е обявил: сверката не бива да ги махне преди него,
// защото тогава краят би минал без сигнал.
const ringing = new Set<string>();
/** Изтеклите стават готови точно веднъж. Връща ги с крайния момент и известието им, за да се реши как да се обявят. */
export function settleTimers(): T.Timer[] {
  const before = load();
  const { timers, finished } = T.settle(before, Date.now());
  for (const f of finished) put(timers.find((t) => t.id === f.id)!);
  const over = before.filter((t) => finished.some((f) => f.id === t.id));
  for (const t of over) if (t.notificationId) ringing.add(t.notificationId);
  return over;
}
/** Приложението е отпред: звукът идва веднага, а закъсняващото известие се маха. Връща дали екранът да съобщи. */
export async function announce(t: T.Timer): Promise<boolean> {
  const pending = await inTurn(async () => {
    if (!t.notificationId) return false;
    const waits = (await Notifications.getAllScheduledNotificationsAsync().catch(() => [])).some((n) => n.identifier === t.notificationId);
    if (waits) await cancel(t.notificationId);
    ringing.delete(t.notificationId);
    return waits;
  });
  const { show, sound } = T.alertFor(t, Date.now(), pending);
  // Три кратки сигнала: един лесно се пропуска в кухня. Без лента отгоре, за нея решава setNotificationHandler.
  if (sound) for (const wait of [0, 2200, 4400]) setTimeout(() => { if (AppState.currentState === 'active' && get(t.id)?.state === 'done') Notifications.scheduleNotificationAsync({ content: content(t), trigger: { channelId: 'timers' } }).catch(() => {}); }, wait);
  return show;
}
/** При старт и при връщане: чужди известия се махат, а на работещ таймер без известие се записва ново (без повторение). */
export const reconcile = (): Promise<void> => inTurn(async () => {
  const exact = (await exactAlarm().catch(() => 'none')) === 'granted';
  // Смененото разрешение за точни аларми трие или обезсмисля вече записаните, затова всички се записват наново.
  const again = (getMeta('exact') === '1') !== exact;
  setMeta('exact', exact ? '1' : '0');
  const planned = new Set((await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier));
  const mine = new Set(load().map((t) => t.notificationId).filter(Boolean));
  for (const id of planned) if (!ringing.has(id) && (again || !mine.has(id))) await cancel(id);
  // Изтекъл, но още необявен таймер, чието известие току-що е махнато: екранът трябва сам да даде сигнал.
  if (again) for (const t of load()) if (t.state === 'running' && t.endsAt! <= Date.now() && t.notificationId && planned.has(t.notificationId)) put({ ...t, notificationId: undefined });
  for (const t of load()) if (t.state === 'running' && t.endsAt! > Date.now() && (again || !t.notificationId || !planned.has(t.notificationId))) { put({ ...t, notificationId: undefined }); await plan(t.id); }
});
