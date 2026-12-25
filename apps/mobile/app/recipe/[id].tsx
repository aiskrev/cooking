import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Detail, Locale, Summary } from '../../src/core/contract';
import { Ingredients, Servings } from '../../src/features/ingredients';
import { NameSheet } from '../../src/features/name-sheet';
import { useDetail } from '../../src/features/use-detail';
import { summary } from '../../src/data/catalog';
import { SITE } from '../../src/data/config';
import { addToList, findBatch, getSession, markViewed, saveCollection, toggleFavorite, toggleInCollection, useBatch, useCollections, useIsFavorite } from '../../src/data/library';
import { cancelDownload, download, estimate, removeOffline, useOfflineStatus } from '../../src/data/offline';
import { setSettings } from '../../src/data/settings';
import { Shelf } from '../../src/ui/cards';
import { afterSheet, Bar, Btn, Chip, Empty, IconBtn, Notice, Photo, Sheet, snack, Txt } from '../../src/ui/kit';
import { count, megabytes, minutes } from '../../src/ui/strings';
import { radius, space, useUi } from '../../src/ui/theme';

export default function RecipeScreen() {
  const { t, locale: ui } = useUi();
  const p = useLocalSearchParams<{ id: string; lang?: string; step?: string }>();
  // Връзка от сайта се отваря на езика на адреса, дори същата рецепта вече да е отворена на другия; настройката на човека не се сменя.
  const linked: Locale = p.lang === 'bg' || p.lang === 'en' ? p.lang : ui;
  const [locale, setLocale] = useState<Locale>(linked);
  useEffect(() => setLocale(linked), [linked]);
  const d = useDetail(locale, p.id);
  const other: Locale = locale === 'bg' ? 'en' : 'bg';
  return (
    <View style={{ flex: 1 }}>
      <Bar left={<IconBtn icon="back" label={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} testID="back" />}
        title={d.state === 'ok' ? d.detail.title : ''} right={d.state === 'ok' ? <Actions detail={d.detail} /> : null} />
      {d.state === 'ok' ? <Body key={`${locale}-${p.id}`} detail={d.detail} stale={d.stale} step={Number(p.step) || undefined} />
        : d.state === 'loading' ? <ActivityIndicator style={{ marginTop: 60 }} />
        : d.state === 'other-language' ? <Empty text={t('recipe.noLang')}><Btn label={t('recipe.openOther', { lang: t(`lang.${other}`) })} onPress={() => setLocale(other)} /></Empty>
        : <Empty text={t(d.state === 'gone' ? 'recipe.gone' : 'recipe.noText')}>{d.state === 'error' ? <Btn label={t('offline.retry')} onPress={d.retry} /> : <Btn label={t('tab.discover')} onPress={() => router.navigate('/discover')} />}</Empty>}
    </View>
  );
}

function Actions({ detail: d }: { detail: Detail }) {
  const { t } = useUi();
  const fav = useIsFavorite(d.id);
  const share = async () => { try { await Share.share({ message: `${d.title}\n${SITE}${d.url}` }); } catch { snack(t('common.error')); } };
  return <><IconBtn testID="favorite" icon="heart" active={fav} label={t(fav ? 'recipe.unfavorite' : 'recipe.favorite')} onPress={() => toggleFavorite(d.id)} /><IconBtn testID="share" icon="share" label={t('recipe.share')} onPress={share} /></>;
}

function Offline({ d }: { d: Detail }) {
  const { t, locale } = useUi();
  const s = useOfflineStatus(d.id);
  const [asking, setAsking] = useState(false);
  const ask = async () => {
    setAsking(true);
    const size = await estimate(d).catch(() => 0);
    setAsking(false);
    Alert.alert(t('recipe.offline'), size ? t('offline.ask', { size: megabytes(locale, size) }) : t('offline.askNoSize'), [{ text: t('common.cancel'), style: 'cancel' }, { text: t('offline.get'), onPress: () => { download(d.id, size); } }]);
  };
  if (s.state === 'bundled') return <Btn testID="offline-ready" icon="check" label={t('recipe.offlineReady')} disabled />;
  if (s.state === 'ready') return <Btn testID="offline-ready" icon="check" label={`${t('recipe.offlineReady')} · ${megabytes(locale, s.bytes)}`} onPress={() => Alert.alert(t('recipe.offlineReady'), undefined, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('recipe.remove'), style: 'destructive', onPress: () => removeOffline(d.id) }])} />;
  if (s.state === 'loading') return <Btn testID="offline-cancel" icon="close" label={`${s.total ? t('offline.progress', { a: s.done, b: s.total }) : t('offline.start')} · ${t('offline.cancel')}`} onPress={() => cancelDownload(d.id)} />;
  return <View style={{ gap: 4 }}><Btn testID="offline" icon="down" busy={asking} label={s.state === 'error' ? t('offline.retry') : t('recipe.offline')} onPress={ask} />{s.state === 'error' && s.error ? <Txt testID="offline-error" v="small" accessibilityLiveRegion="polite">{t(`offline.${s.error}`)}</Txt> : null}</View>;
}

function Collections({ id }: { id: string }) {
  const { t } = useUi();
  const list = useCollections();
  const [open, setOpen] = useState(false); const [naming, setNaming] = useState(false);
  return (
    <><Btn testID="collections" icon="folder" label={t('recipe.collection')} onPress={() => (list.length ? setOpen(true) : setNaming(true))} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('kitchen.collections')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((k) => <Chip key={k.id} label={k.name} on={k.items.includes(id)} onPress={() => toggleInCollection(k.id, id)} />)}</View>
        <Btn icon="plus" label={t('kitchen.newCollection')} onPress={() => { setOpen(false); afterSheet(() => setNaming(true)); }} />
      </Sheet>
      <NameSheet open={naming} onClose={() => setNaming(false)} title={t('kitchen.newCollection')} label={t('kitchen.collectionName')} onSave={(n) => toggleInCollection(saveCollection(n), id)} /></>
  );
}

function Body({ detail: d, stale, step }: { detail: Detail; stale: boolean; step?: number }) {
  const { c, t, locale } = useUi();
  const { width, height } = useWindowDimensions();
  const { bottom, left, right } = useSafeAreaInsets();
  const batch = useBatch(d.id);
  const [servings, setServings] = useState(batch?.servings ?? d.servings);
  const [asking, setAsking] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); const content = useRef<ComponentRef<typeof View>>(null); const target = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { markViewed(d.id); }, [d.id]);
  useEffect(() => {
    if (!step) return;
    const x = setTimeout(() => { if (target.current && content.current) target.current.measureLayout(content.current, (_l, y) => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: false }), () => {}); }, 450);
    return () => clearTimeout(x);
  }, [step]);
  const total = d.time.prep + d.time.cook + d.time.rest;
  const photo = d.hero ?? d.cover;
  const w = width - left - right;
  const add = async (mode: 'replace' | 'more') => { setAsking(false); try { await addToList(d.id, servings, mode); snack(t('list.added'), { label: t('tab.list'), run: () => router.navigate('/list') }); } catch { snack(t('recipe.noText')); } };
  const cook = () => router.push({ pathname: '/cook/[id]', params: { id: d.id, servings: String(servings), lang: d.locale } });
  const time = (label: string, m: number) => (m ? <View key={label}><Txt v="small" color={c.muted}>{label}</Txt><Txt>{minutes(t, m)}</Txt></View> : null);
  const para = (title: string, text?: string) => (text ? <View style={{ gap: 4 }}><Txt v="h2">{title}</Txt><Txt>{text}</Txt></View> : null);
  const bullets = (title: string, l: string[]) => (l.length ? <View style={{ gap: 6 }}><Txt v="h2">{title}</Txt>{l.map((x, i) => <Txt key={i}>•  {x}</Txt>)}</View> : null);
  const related = d.related.map((id) => summary(d.locale, id)).filter((r): r is Summary => !!r);
  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" ref={scroll} testID="recipe" contentContainerStyle={{ paddingBottom: 24, paddingLeft: left, paddingRight: right }}>
        <View ref={content} collapsable={false} style={{ gap: space.l }}>
          {photo !== undefined ? <Photo src={d.photos[photo].src} width={800} alt={d.photos[photo].alt} style={{ width: w, height: Math.min(w * 0.75, height * 0.6) }} /> : null}
          <View style={{ paddingHorizontal: space.m, gap: space.l }}>
            <View style={{ gap: 8 }}>
              <Txt v="small" color={c.copper}>{[d.category, d.cuisine].filter(Boolean).join(' · ')}</Txt>
              <Txt v="display">{d.title}</Txt>
              <Txt color={c.muted}>{d.description}</Txt>
              {d.notice.illustrative ? <Txt v="small" color={c.copper}>{t('recipe.illustrative')}</Txt> : null}
            </View>
            {stale ? <Notice text={t('recipe.stale')} /> : null}
            {d.notice.review ? <Notice text={d.notice.review} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
              {total ? [time(t('recipe.prep'), d.time.prep), time(t('recipe.cookTime'), d.time.cook), time(t('recipe.rest'), d.time.rest), time(t('recipe.total'), total)] : <Txt color={c.muted}>{t('recipe.unknownTime')}</Txt>}
              {d.difficulty ? <View><Txt v="small" color={c.muted}>{t('recipe.difficulty')}</Txt><Txt>{d.difficulty}</Txt></View> : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Offline d={d} /><Collections id={d.id} />{d.photos.length > 1 ? <Btn testID="gallery" icon="book" label={t('recipe.gallery')} onPress={() => router.push({ pathname: '/gallery/[id]', params: { id: d.id, lang: d.locale } })} /> : null}</View>
            {d.intro ? <Txt>{d.intro}</Txt> : null}
            <View style={{ gap: 12 }}><Txt v="h2">{t('recipe.ingredients')}</Txt><Servings detail={d} value={servings} onChange={setServings} /><Ingredients detail={d} servings={servings} />
              {batch && batch.servings !== servings ? <Notice text={t('list.updateAsk', { a: count(t, 'recipe.servings', batch.servings), b: count(t, 'recipe.servings', servings) })}><Btn testID="list-update" label={t('list.update')} onPress={() => add('replace')} /></Notice> : null}
            </View>
            {bullets(t('recipe.mise'), d.mise)}
            <View style={{ gap: space.l }}><Txt v="h2">{t('recipe.steps')}</Txt>{d.steps.map((s) => (
              <View key={s.n} testID={`step-${s.n}`} ref={s.n === step ? target : undefined} collapsable={false} style={[{ gap: 10 }, s.n === step && { borderLeftWidth: 3, borderColor: c.accent, paddingLeft: 12 }]}>
                <Txt v="small" color={c.copper}>{t('recipe.step', { n: s.n })}{s.minutes ? ` · ${minutes(t, s.minutes)}` : ''}</Txt>
                {s.title ? <Txt v="h2">{s.title}</Txt> : null}
                {s.photo !== undefined ? <Photo src={d.photos[s.photo].src} width={800} alt={d.photos[s.photo].alt} style={{ width: Math.min(w - 2 * space.m, width > height ? height * 0.8 : w), maxWidth: '100%', aspectRatio: 4 / 3, borderRadius: radius }} /> : null}
                <Txt>{s.text}</Txt>
                {([['recipe.why', s.why], ['recipe.cue', s.cue], ['recipe.avoid', s.avoid]] as const).map(([k, x]) => (x ? <Txt key={k} v="small" color={c.muted}>{t(k)}: {x}</Txt> : null))}
              </View>
            ))}</View>
            {para(t('recipe.technique'), d.technique)}{para(t('recipe.temperature'), d.temperature)}{para(t('recipe.balance'), d.balance)}
            {bullets(t('recipe.tips'), d.tips)}{bullets(t('recipe.mistakes'), d.mistakes)}{bullets(t('recipe.substitutions'), d.substitutions)}
            {para(t('recipe.plating'), d.plating)}{para(t('recipe.serving'), d.serving)}{para(t('recipe.storage'), d.storage)}{para(t('recipe.context'), d.context)}
            {d.notes.length ? <View style={{ gap: 8 }}>{d.notes.map((x, i) => <Txt key={i} v={x.k === 'h' ? 'h2' : 'body'}>{x.k === 'li' ? `•  ${x.x}` : x.x}</Txt>)}</View> : null}
            {(d.allergens.length ? d.allergens : d.possibleAllergens).length ? <Notice title={t('recipe.allergens')} text={(d.allergens.length ? d.allergens : d.possibleAllergens).join(', ')} /> : null}
            {d.notice.illustrative ? <Notice title={t('recipe.illustrative')} text={d.notice.illustrative} /> : null}
            {d.notice.translation ? <Notice text={d.notice.translation} /> : null}
            <Btn testID="open-web" kind="plain" label={t('recipe.openWeb')} onPress={() => Linking.openURL(SITE + d.url).catch(() => snack(t('common.error')))} />
            {d.locale !== locale ? <Btn kind="plain" label={`${t('settings.language')}: ${t(`lang.${d.locale}`)}`} onPress={() => setSettings({ locale: d.locale })} /> : null}
          </View>
          <Shelf title={t('recipe.related')} items={related} />
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 10, paddingBottom: bottom + 10, paddingLeft: left + 10, paddingRight: right + 10, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
        <Btn testID="add-list" icon="list" label={t('recipe.list')} onPress={() => (findBatch(d.id) ? setAsking(true) : add('replace'))} style={{ flex: 1 }} />
        <Btn testID="start-cook" kind="primary" icon="pot" label={getSession(d.id) ? t('cook.resume') : t('recipe.cook')} onPress={cook} style={{ flex: 1.3 }} />
      </View>
      <Sheet open={asking} onClose={() => setAsking(false)} title={t('recipe.list')}>
        <Txt>{t('list.already', { n: count(t, 'recipe.servings', batch?.servings ?? d.servings) })}</Txt>
        <Btn testID="list-replace" kind="primary" label={`${t('list.replace')}: ${count(t, 'recipe.servings', servings)}`} onPress={() => add('replace')} />
        <Btn testID="list-more" label={t('list.moreBatch')} onPress={() => add('more')} />
      </Sheet>
    </>
  );
}
