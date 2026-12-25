import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeCount, matches, toggle, type Filters } from '../../src/core/search';
import { catalog, search } from '../../src/data/catalog';
import { useLive } from '../../src/data/db';
import { Row } from '../../src/ui/cards';
import { Btn, Chip, Empty, Icon, IconBtn, Sheet, Txt } from '../../src/ui/kit';
import { count, type Key } from '../../src/ui/strings';
import { radius, space, useUi } from '../../src/ui/theme';

export default function Discover() {
  const { c, t, locale } = useUi();
  const { top, left, right } = useSafeAreaInsets();
  const p = useLocalSearchParams<{ focus?: string; facet?: string; option?: string }>();
  const input = useRef<ComponentRef<typeof TextInput>>(null); const list = useRef<FlatList>(null);
  const [q, setQ] = useState(''); const [filters, setFilters] = useState<Filters>({}); const [open, setOpen] = useState(false);
  useEffect(() => { if (p.focus) { const x = setTimeout(() => input.current?.focus(), 150); return () => clearTimeout(x); } }, [p.focus]);
  useEffect(() => { if (p.facet && p.option) { setQ(''); setFilters({ [p.facet]: [p.option] }); router.setParams({ facet: undefined, option: undefined }); } }, [p.facet, p.option]);
  const cat = useLive(['catalog', 'settings'], () => catalog(locale), [locale]);
  const dq = useDeferredValue(q);
  const hits = useMemo(() => search(locale, dq), [cat, locale, dq]);
  const shown = useMemo(() => hits.filter((r) => matches(r, filters)), [hits, filters]);
  // Нова заявка започва отгоре; връщането от рецепта пази мястото, защото екранът остава жив.
  useEffect(() => { list.current?.scrollToOffset({ offset: 0, animated: false }); }, [dq, filters]);
  const n = activeCount(filters);
  const labels = cat.head.facets.flatMap((f) => f.options.filter((o) => filters[f.key]?.includes(o.id)).map((o) => ({ key: f.key, ...o })));
  return (
    <View style={{ flex: 1, paddingTop: top + 8, paddingLeft: left, paddingRight: right }}>
      <View style={{ paddingHorizontal: space.m, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface, paddingLeft: 14 }}>
          <Icon name="search" color={c.muted} size={20} />
          <TextInput ref={input} testID="search" value={q} onChangeText={setQ} placeholder={t('search.placeholder')} placeholderTextColor={c.muted} accessibilityLabel={t('search.placeholder')} returnKeyType="search" autoCorrect={false} style={{ flex: 1, minHeight: 50, paddingHorizontal: 10, fontSize: 17, color: c.text }} />
          {q ? <IconBtn icon="close" label={t('search.clear')} onPress={() => setQ('')} testID="search-clear" /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Btn testID="filters" label={n ? `${t('search.filters')} (${n})` : t('search.filters')} icon="filter" onPress={() => { Keyboard.dismiss(); setOpen(true); }} />
          <Btn testID="pantry" label={t('search.pantry')} icon="pot" onPress={() => router.push('/pantry')} />
        </View>
        {labels.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{labels.map((o) => <Chip key={o.key + o.id} label={o.label} on remove onPress={() => setFilters((f) => toggle(f, o.key, o.id))} />)}</ScrollView> : null}
        <Txt testID="result-count" v="small" color={c.muted} accessibilityLiveRegion="polite">{count(t, 'search.results', shown.length)}</Txt>
      </View>
      <FlatList ref={list} testID="results" data={shown} keyExtractor={(r) => r.id} renderItem={({ item }) => <Row r={item} />} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" initialNumToRender={10} windowSize={7} contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={<Empty text={t('search.none')}>{n ? <Btn label={t('search.reset')} onPress={() => setFilters({})} testID="reset-filters" /> : null}</Empty>} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('search.filters')} footer={<View style={{ flexDirection: 'row', gap: 8 }}>
        {n ? <Btn testID="filters-reset" label={t('search.reset')} onPress={() => setFilters({})} style={{ flex: 1 }} /> : null}
        <Btn testID="filters-done" kind="primary" label={`${t('search.done')}: ${count(t, 'search.results', shown.length)}`} onPress={() => setOpen(false)} style={{ flex: 1.6 }} /></View>}>
        {cat.head.facets.map((f) => (
          <View key={f.key} style={{ gap: 8 }}><Txt v="small" color={c.copper}>{t(`facet.${f.key}` as Key)}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{f.options.map((o) => <Chip key={o.id} label={o.label} on={filters[f.key]?.includes(o.id)} onPress={() => setFilters((x) => toggle(x, f.key, o.id))} />)}</View></View>
        ))}
      </Sheet>
    </View>
  );
}
