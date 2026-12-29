import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Summary } from '../../src/core/contract';
import { NameSheet } from '../../src/features/name-sheet';
import { catalog } from '../../src/data/catalog';
import { useLive } from '../../src/data/db';
import { saveCollection, useCollections, useIds, useShowsNotes } from '../../src/data/library';
import { useOfflineIds } from '../../src/data/offline';
import { Row } from '../../src/ui/cards';
import { Btn, Chip, Empty, Icon, IconBtn, Txt } from '../../src/ui/kit';
import { count } from '../../src/ui/strings';
import { space, useUi } from '../../src/ui/theme';

const TABS = ['favorites', 'offline', 'recent', 'cooked', 'collections'] as const;
export default function Kitchen() {
  const { c, t, locale } = useUi();
  const { top, left, right } = useSafeAreaInsets();
  const [tab, setTab] = useState<(typeof TABS)[number]>('favorites');
  const [naming, setNaming] = useState(false);
  const cat = useLive(['catalog', 'settings'], () => catalog(locale), [locale]);
  const lists = { favorites: useIds('favorite'), offline: useOfflineIds(), recent: useIds('viewed'), cooked: useIds('cooked') };
  const collections = useCollections(), notes = useShowsNotes();
  const ids = tab === 'collections' ? [] : lists[tab];
  const items = ids.map((id) => cat.byId.get(id)).filter((r): r is Summary => !!r);
  const hidden = ids.length - items.length;
  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.m }}><Txt v="h1" style={{ flex: 1 }}>{t('tab.kitchen')}</Txt><IconBtn icon="gear" label={t('settings.title')} onPress={() => router.push('/settings')} testID="settings" /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: space.m }}>{TABS.map((k) => <Chip key={k} label={t(`kitchen.${k}`)} on={tab === k} onPress={() => setTab(k)} />)}</View>
      {tab === 'offline' ? <Txt v="small" color={c.muted} style={{ paddingHorizontal: space.m }}>{t('kitchen.offlineNote')}</Txt> : null}
      {tab === 'cooked' && notes ? <Btn testID="notes" kind="plain" icon="book" label={t('notes.title')} style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/notes')} /> : null}
      {hidden ? <Txt v="small" color={c.muted} style={{ paddingHorizontal: space.m }}>{count(t, 'kitchen.hidden', hidden)}</Txt> : null}
    </View>
  );
  const box = { paddingTop: top + 8, paddingBottom: 24, paddingLeft: left, paddingRight: right };
  if (tab === 'collections') {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={box}>{header}
        {collections.length ? collections.map((k) => (
          <Pressable key={k.id} testID={`collection-${k.name}`} accessibilityRole="link" accessibilityLabel={`${k.name}, ${count(t, 'search.results', k.items.length)}`} onPress={() => router.push({ pathname: '/collection/[id]', params: { id: k.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.m, minHeight: 60, borderBottomWidth: 1, borderColor: c.line }}>
            <Icon name="folder" color={c.accent} /><Txt style={{ flex: 1 }}>{k.name}</Txt><Txt v="small" color={c.muted}>{k.items.length}</Txt>
          </Pressable>
        )) : <Empty text={t('kitchen.none.collections')} />}
        <View style={{ padding: space.m }}><Btn testID="new-collection" icon="plus" label={t('kitchen.newCollection')} onPress={() => setNaming(true)} /></View>
        <NameSheet open={naming} onClose={() => setNaming(false)} title={t('kitchen.newCollection')} label={t('kitchen.collectionName')} onSave={(n) => saveCollection(n)} />
      </ScrollView>
    );
  }
  return <FlatList keyboardShouldPersistTaps="handled" data={items} keyExtractor={(r) => r.id} contentContainerStyle={box} ListHeaderComponent={header} renderItem={({ item }) => <Row r={item} />} ListEmptyComponent={tab === 'offline' ? undefined : <Empty text={t(`kitchen.none.${tab}`)} />} />;
}
