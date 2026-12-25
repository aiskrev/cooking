import { useMemo, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { pantry } from '../src/core/search';
import { fold, fromLatin } from '../src/core/text';
import { catalog } from '../src/data/catalog';
import { getMeta, setMeta, touch, useLive } from '../src/data/db';
import { Row } from '../src/ui/cards';
import { Bar, Chip, Empty, IconBtn, Txt, useSides } from '../src/ui/kit';
import { goBack } from '../src/ui/navigate';
import { count } from '../src/ui/strings';
import { radius, space, useUi } from '../src/ui/theme';

const read = (): string[] => { try { return JSON.parse(getMeta('pantry') ?? '[]'); } catch { return []; } };
export default function Pantry() {
  const { c, t, locale } = useUi();
  const sides = useSides();
  const [text, setText] = useState('');
  const have = useLive(['library'], read);
  const save = (l: string[]) => { setMeta('pantry', JSON.stringify(l)); touch('library'); };
  const add = () => { const v = locale === 'bg' ? fromLatin(text.trim()) : text.trim(); if (v && !have.some((h) => fold(h) === fold(v))) save([...have, v.slice(0, 60)]); setText(''); };
  const cat = useLive(['catalog'], () => catalog(locale), [locale]);
  const list = useMemo(() => pantry(cat.list, have, cat.head.aliases), [cat, have]);
  const line = (label: string, items: string[], color: string) => (items.length ? <Txt v="small" color={color}>{label}: {items.join(', ')}</Txt> : null);
  return (
    <View style={{ flex: 1 }}>
      <Bar title={t('search.pantry')} left={<IconBtn icon="back" label={t('common.back')} onPress={goBack} testID="back" />} />
      <FlatList data={list} keyExtractor={(x) => x.recipe.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...sides, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ padding: space.m, gap: 12 }}>
            <Txt v="small" color={c.muted}>{t('pantry.intro')}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: radius, backgroundColor: c.surface }}>
              <TextInput testID="pantry-input" value={text} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" placeholder={t('pantry.add')} placeholderTextColor={c.muted} accessibilityLabel={t('pantry.add')} style={{ flex: 1, minHeight: 50, paddingHorizontal: 14, fontSize: 17, color: c.text }} />
              <IconBtn icon="plus" label={t('list.add')} onPress={add} testID="pantry-add" />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{have.map((h) => <Chip key={h} label={h} on remove onPress={() => save(have.filter((x) => x !== h))} />)}</View>
            {have.length ? <Txt testID="pantry-count" v="small" color={c.muted} accessibilityLiveRegion="polite">{count(t, 'search.results', list.length)}</Txt> : null}
          </View>
        }
        ListEmptyComponent={have.length ? <Empty text={t('pantry.none')} /> : undefined}
        renderItem={({ item }) => <Row r={item.recipe} note={<View style={{ gap: 2, marginTop: 4 }}>{line(t('pantry.found'), item.found, c.success)}{line(t('pantry.unsure'), item.unsure, c.copper)}{item.missing.length ? line(t('pantry.missing'), item.missing, c.muted) : <Txt v="small" color={c.success}>{t('pantry.nothing')}</Txt>}</View>} />} />
    </View>
  );
}
