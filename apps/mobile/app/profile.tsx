// „Профил и синхронизация“ (F19): вход, избор, преглед преди обединяване, състояние и изход. Паролата живее само в полето и се забравя след опита.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, ScrollView, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { CATEGORIES, withNeeds, type Category } from '../src/core/sync-store';
import { SITE } from '../src/data/config';
import { join, login, logout, look, profile, syncNow, tidyCode, useProfile, type LoginFail, type Profile, type Review, type ReviewFail } from '../src/data/profile';
import { Bar, Btn, Chip, IconBtn, Notice, Sheet, snack, Txt, useSides } from '../src/ui/kit';
import { goBack, openOnSite } from '../src/ui/navigate';
import { statusText } from '../src/features/profile-status';
import type { Key } from '../src/ui/strings';
import { radius, space, useUi } from '../src/ui/theme';

export default function ProfileScreen() {
  const { t } = useUi();
  const p = useProfile(), a = p.account;
  const sides = useSides(space.m);
  const [step, setStep] = useState<Review | 'choose' | null>(null);
  useEffect(() => { tidyCode().catch(() => {}); }, []);
  const body = !a || p.phase === 'signin' ? <Login p={p} /> : step && step !== 'choose' ? <Preview r={step} back={() => setStep(a.ok ? null : 'choose')} done={() => setStep(null)} /> : !a.ok || step === 'choose' ? <Choose on={a.on} first={!a.ok} next={setStep} cancel={() => setStep(null)} /> : <On p={p} change={() => setStep('choose')} />;
  return (
    <View style={{ flex: 1 }}>
      <Bar title={t('profile.title')} left={<IconBtn icon="back" label={t('common.back')} onPress={goBack} testID="back" />} />
      <ScrollView testID="profile-screen" keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...sides, paddingTop: space.m, gap: space.l, paddingBottom: 48 }}>
        {a ? <View style={{ gap: 4 }}><Txt testID="profile-name" v="h2">{t('profile.who', { name: a.name })}</Txt></View> : null}
        {body}
        {a ? <Out p={p} /> : null}
      </ScrollView>
    </View>
  );
}
function Field(p: TextInputProps & { label: string }) {
  const { c } = useUi();
  return <View style={{ gap: 4 }}><Txt v="small" color={c.muted}>{p.label}</Txt><TextInput accessibilityLabel={p.label} autoCapitalize="none" autoCorrect={false} spellCheck={false} {...p} style={{ minHeight: 52, borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface, color: c.text, fontSize: 17, paddingHorizontal: 14 }} /></View>;
}
const Problem = ({ text }: { text: string }) => { const { c } = useUi(); return <Txt testID="profile-problem" accessibilityLiveRegion="assertive" color={c.danger}>{text}</Txt>; };

function Login({ p }: { p: Profile }) {
  const { c, t, locale } = useUi();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [seen, setSeen] = useState(false), [busy, setBusy] = useState(false), [fail, setFail] = useState<LoginFail | null>(null);
  const go = async () => {
    if (busy || !email.trim() || !password) return;
    Keyboard.dismiss(); setBusy(true); setFail(null);
    const r = await login(email, password, locale).catch(() => ({ fail: 'server' as const, moved: false }));
    setPassword(''); setBusy(false);
    if (r.fail) setFail(r.fail); else if (r.moved) snack(t('profile.moved'));
  };
  return (
    <View style={{ gap: space.m }}>
      {p.phase === 'signin' ? <Notice text={t('profile.st.signin')} /> : <Txt>{t('profile.lead')}</Txt>}
      {p.pending.waiting ? <Txt testID="profile-waiting" v="small" color={c.muted}>{t('profile.waiting', { n: p.pending.waiting })}</Txt> : null}
      <Field testID="profile-email" label={t('profile.email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="username" maxLength={254} />
      <Field testID="profile-password" label={t('profile.password')} value={password} onChangeText={setPassword} secureTextEntry={!seen} autoComplete="current-password" textContentType="password" maxLength={200} onSubmitEditing={go} />
      <Btn testID="profile-see" kind="plain" style={{ alignSelf: 'flex-start' }} label={t(seen ? 'profile.hidePassword' : 'profile.showPassword')} onPress={() => setSeen(!seen)} />
      {fail ? <Problem text={t(`profile.fail.${fail}`)} /> : null}
      <Btn testID="profile-login" kind="primary" busy={busy} disabled={busy || !email.trim() || !password} label={t('profile.login')} onPress={go} />
      <Txt v="small" color={c.muted}>{t('profile.store')}</Txt>
      <Btn kind="plain" label={t('profile.site')} onPress={() => openOnSite(SITE + (locale === 'bg' ? '/bg/vhod/' : '/en/login/')).catch(() => snack(t('common.error')))} />
    </View>
  );
}

function Choose({ on, first, next, cancel }: { on: Category[]; first: boolean; next: (r: Review) => void; cancel: () => void }) {
  const { c, t } = useUi();
  const [set, setSet] = useState<Category[]>(first && !on.length ? [...CATEGORIES] : on), [busy, setBusy] = useState(false), [fail, setFail] = useState<ReviewFail | null>(null);
  // бележките са към сготвеното: включват и него, а без него се изключват
  const flip = (k: Category, v: boolean) => setSet(withNeeds(v ? [...set, k, ...(k === 'notes' ? ['diary' as const] : [])] : set.filter((x) => x !== k)));
  const go = async () => { setBusy(true); setFail(null); const r = await look(set).catch(() => 'server' as const); setBusy(false); if (typeof r === 'string') setFail(r); else next(r); };
  return (
    <View style={{ gap: space.m }}>
      <Txt v="h2">{t('profile.choose')}</Txt>
      <View>{CATEGORIES.map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8, gap: 12, borderBottomWidth: 1, borderColor: c.line }}>
          <View style={{ flex: 1 }}><Txt>{t(`profile.cat.${k}`)}</Txt><Txt v="small" color={c.muted}>{t(`profile.cat.${k}.hint`)}</Txt></View>
          <Switch testID={`sync-${k}`} accessibilityLabel={t(`profile.cat.${k}`)} value={set.includes(k)} onValueChange={(v) => flip(k, v)} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} />
        </View>
      ))}</View>
      <Txt v="small" color={c.muted}>{t('profile.siteOnly')}</Txt>
      {fail ? <Problem text={t(`profile.fail.${fail}`)} /> : null}
      {set.length ? null : <Txt v="small" color={c.muted}>{t('profile.need')}</Txt>}
      <Btn testID="profile-look" kind="primary" busy={busy} disabled={busy || !set.length} label={t(busy ? 'profile.looking' : 'profile.look')} onPress={go} />
      {first ? null : <Btn kind="plain" label={t('common.cancel')} onPress={cancel} />}
    </View>
  );
}

function Preview({ r, back, done }: { r: Review; back: () => void; done: () => void }) {
  const { c, t } = useUi();
  const [prefer, setPrefer] = useState<'profile' | 'phone'>('profile'), [busy, setBusy] = useState(false), [fail, setFail] = useState(false);
  const differ = r.rows.some((x) => x.differ);
  const go = async () => { setBusy(true); setFail(false); const ok = await join(r, prefer).catch(() => false); setBusy(false); if (ok) { snack(t('profile.joined')); done(); } else setFail(true); };
  return (
    <View testID="profile-review" style={{ gap: space.m }}>
      <Txt v="h2">{t('profile.review')}</Txt>
      <Txt>{t('profile.reviewLead')}</Txt>
      <View>{r.rows.map((x) => { const text = t('profile.row', { here: x.here, there: x.there }) + (x.differ ? `, ${t('profile.rowDiffer', { n: x.differ })}` : ''); return (
        <View key={x.category} accessible style={{ minHeight: 56, justifyContent: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}><Txt>{t(`profile.cat.${x.category}`)}</Txt><Txt testID={`review-${x.category}`} v="small" color={x.differ ? c.copper : c.muted}>{text}</Txt></View>
      ); })}</View>
      {r.left ? <Txt v="small" color={c.muted}>{t('profile.left')}</Txt> : null}
      {differ ? <View style={{ gap: 8 }}><Txt v="small" color={c.copper}>{t('profile.prefer')}</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['profile', 'phone'] as const).map((k) => <Chip key={k} label={t(`profile.prefer.${k}`)} on={prefer === k} onPress={() => setPrefer(k)} />)}</View><Txt v="small" color={c.muted}>{t('profile.preferNote')}</Txt></View> : null}
      {fail ? <Problem text={t('profile.joinFail')} /> : null}
      <Btn testID="profile-join" kind="primary" busy={busy} disabled={busy} label={t(busy ? 'profile.joining' : 'profile.join')} onPress={go} />
      <Btn testID="profile-as-is" label={t('profile.asIs')} disabled={busy} onPress={back} />
    </View>
  );
}

function On({ p, change }: { p: Profile; change: () => void }) {
  const { c, t } = useUi();
  const busy = p.phase === 'busy';
  return (
    <View style={{ gap: space.m }}>
      <Txt testID="profile-status" accessibilityLiveRegion="polite">{statusText(t, p)}</Txt>
      {p.pending.waiting ? <Txt testID="profile-waiting" v="small" color={c.muted}>{t('profile.waiting', { n: p.pending.waiting })}</Txt> : null}
      {p.pending.held ? <Txt v="small" color={c.muted}>{t('profile.held', { n: p.pending.held })}</Txt> : null}
      {p.pending.copies ? <Notice text={t('profile.copies')}><Btn testID="profile-copies" kind="plain" label={t('profile.openNotes')} onPress={() => router.push('/notes')} /></Notice> : null}
      <Btn testID="profile-sync" kind="primary" busy={busy} disabled={busy} label={t('profile.now')} onPress={() => { void syncNow(); }} />
      <Txt v="small" color={c.muted}>{p.account!.on.map((k) => t(`profile.cat.${k}` as Key)).join(', ')}</Txt>
      <Btn testID="profile-change" label={t('profile.change')} disabled={busy} onPress={change} />
    </View>
  );
}

function Out({ p }: { p: Profile }) {
  const { t, c } = useUi();
  const [open, setOpen] = useState(false), [records, setRecords] = useState(false), [busy, setBusy] = useState(false), [stuck, setStuck] = useState(false);
  const ok = !!p.account?.ok, n = p.pending.waiting;
  const go = async (keep: boolean) => { setBusy(true); const told = await logout({ keep, records }).catch(() => false); setBusy(false); setOpen(false); snack(t(told ? 'profile.loggedOut' : 'profile.loggedOutSite')); };
  const send = async () => { setBusy(true); setStuck(false); await syncNow(); if (profile().pending.waiting) { setBusy(false); setStuck(true); } else await go(false); };
  return (
    <>
      <Btn testID="profile-logout" kind="plain" label={t('profile.logout')} onPress={() => { Keyboard.dismiss(); setStuck(false); setOpen(true); }} />
      <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title={t('profile.logout')}>
        <Txt>{t(ok ? 'profile.logoutLead' : 'profile.logoutChoose')}</Txt>
        {ok ? <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 12 }}><Txt style={{ flex: 1 }}>{t('profile.logoutKeep')}</Txt><Switch testID="logout-keep" accessibilityLabel={t('profile.logoutKeep')} value={records} onValueChange={setRecords} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} /></View> : null}
        {n ? <>
          <Txt testID="logout-waiting">{t('profile.logoutWaiting', { n })}</Txt>
          {stuck ? <Problem text={t('profile.logoutSendFail')} /> : null}
          {p.phase === 'signin' ? null : <Btn testID="logout-send" kind="primary" busy={busy} disabled={busy} label={t('profile.logoutSend')} onPress={send} />}
          <Btn testID="logout-later" disabled={busy} label={t('profile.logoutLater')} onPress={() => go(true)} />
          <Btn testID="logout-drop" kind="plain" disabled={busy} label={t('profile.logoutDrop')} onPress={() => go(false)} />
        </> : <Btn testID="logout-yes" kind="primary" busy={busy} disabled={busy} label={t('profile.logout')} onPress={() => go(false)} />}
      </Sheet>
    </>
  );
}
