import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import type { Summary } from '../../src/core/contract';
import { NameSheet } from '../../src/features/name-sheet';
import { summary } from '../../src/data/catalog';
import { deleteCollection, saveCollection, toggleInCollection, useCollections } from '../../src/data/library';
import { Row } from '../../src/ui/cards';
import { Bar, Empty, IconBtn, useSides } from '../../src/ui/kit';
import { goBack } from '../../src/ui/navigate';
import { useUi } from '../../src/ui/theme';

export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, c } = useUi();
  const [edit, setEdit] = useState(false);
  const sides = useSides();
  const k = useCollections().find((x) => x.id === id);
  const items = (k?.items ?? []).map((x) => summary(locale, x)).filter((r): r is Summary => !!r);
  const remove = () => Alert.alert(t('kitchen.deleteCollection'), t('kitchen.deleteAsk', { name: k?.name ?? '' }), [{ text: t('common.cancel'), style: 'cancel' }, { text: t('settings.delete'), style: 'destructive', onPress: () => { goBack(); deleteCollection(id); } }]);
  return (
    <View style={{ flex: 1 }}>
      <Bar title={k?.name} left={<IconBtn icon="back" label={t('common.back')} onPress={goBack} testID="back" />} right={k ? <><IconBtn icon="edit" label={t('list.edit')} onPress={() => setEdit(true)} /><IconBtn icon="trash" label={t('kitchen.deleteCollection')} onPress={remove} /></> : null} />
      <FlatList keyboardShouldPersistTaps="handled" data={items} keyExtractor={(r) => r.id} contentContainerStyle={sides} ListEmptyComponent={<Empty text={t('kitchen.emptyCollection')} />} renderItem={({ item }) => <Row r={item} right={<IconBtn icon="close" color={c.muted} label={`${t('timer.cancel')}: ${item.title}`} onPress={() => toggleInCollection(id, item.id)} />} />} />
      <NameSheet open={edit} onClose={() => setEdit(false)} title={t('list.edit')} label={t('kitchen.collectionName')} value={k?.name} onSave={(n) => saveCollection(n, id)} />
    </View>
  );
}
